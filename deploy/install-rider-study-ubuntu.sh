#!/usr/bin/env bash
# Installs the study on Ubuntu. Use --https to add its Nginx virtual host.
set -euo pipefail

if (( EUID != 0 )); then
    printf '%s\n' 'Run this file with sudo bash install-rider-study-ubuntu.sh [--https].' >&2
    exit 1
fi

if (( $# > 1 )) || [[ -n "${1:-}" && "$1" != --https ]]; then
    printf '%s\n' 'Usage: sudo bash install-rider-study-ubuntu.sh [--https]' >&2
    exit 1
fi

revision=3cb9702d46006326fc4f528d243027a25490b682
repository=https://github.com/xjhuang99/rider-study-python.git
release_dir="/opt/rider-study/releases/$revision"
config_dir=/etc/rider-study
service=rider-study.service
port=8765

if ! command -v git >/dev/null || ! command -v python3 >/dev/null || ! command -v curl >/dev/null; then
    apt-get update
    apt-get install -y --no-install-recommends git python3 curl ca-certificates
fi

python3 -c 'import sys; raise SystemExit(sys.version_info < (3, 11))'
if [[ -n "$(ss -H -ltn "( sport = :$port )")" ]] && ! systemctl is-active --quiet "$service"; then
    printf 'Port %s is already in use. Choose a free port before installation.\n' "$port" >&2
    exit 1
fi

install -d -m 0755 /opt/rider-study/releases
install -d -m 0700 "$config_dir"
work=$(mktemp -d /opt/rider-study/.install.XXXXXX)
trap 'rm -rf -- "$work"' EXIT

if [[ ! -d "$release_dir" ]]; then
    git init -q "$work/checkout"
    git -C "$work/checkout" fetch --quiet --depth 1 "$repository" "$revision"
    test "$(git -C "$work/checkout" rev-parse FETCH_HEAD)" = "$revision"
    install -d -m 0755 "$work/release"
    git -C "$work/checkout" archive FETCH_HEAD | tar -xf - -C "$work/release"
    mv -T "$work/release" "$release_dir"
fi

if [[ ! -e "$config_dir/environment" ]]; then
    (
        umask 077
        python3 -c 'import secrets; print("RESEARCHER_PASSWORD=" + secrets.token_urlsafe(24))' > "$work/environment"
    )
    install -m 0600 "$work/environment" "$config_dir/environment"
fi

cat > "$work/$service" <<UNIT
[Unit]
Description=Delivery study prototype

[Service]
Type=simple
DynamicUser=yes
WorkingDirectory=$release_dir
StateDirectory=rider-study
StateDirectoryMode=0700
Environment=HOST=127.0.0.1
Environment=PORT=$port
Environment=STUDY_DB_PATH=/var/lib/rider-study/study.sqlite3
Environment=LLM_PROVIDER=script
Environment=SECURE_COOKIES=1
EnvironmentFile=$config_dir/environment
ExecStart=/usr/bin/python3 -B $release_dir/server.py
Restart=on-failure
RestartSec=2
UMask=0077
PrivateTmp=yes
NoNewPrivileges=yes

[Install]
WantedBy=multi-user.target
UNIT

install -m 0644 "$work/$service" "/etc/systemd/system/$service"
systemctl daemon-reload
systemctl enable "$service"
systemctl restart "$service"

wait_for_study() {
    for attempt in {1..20}; do
        if curl -fsS --noproxy 127.0.0.1 --max-time 3 "http://127.0.0.1:$port/api/study/config" >/dev/null 2>&1; then
            printf 'Study is listening on http://127.0.0.1:%s/\n' "$port"
            printf '%s\n' 'Researcher password is stored in /etc/rider-study/environment (root-readable).'
            return 0
        fi
        sleep 0.5
    done

    printf '%s\n' 'The app did not answer locally. Inspect: sudo journalctl -u rider-study.service -n 30 --no-pager' >&2
    return 1
}

write_nginx_config() {
    local redirect='return 404;'
    if [[ "$1" == tls ]]; then
        redirect='return 308 https://study.xjhuang.com$request_uri;'
    fi
    cat <<NGINX
# Managed by install-rider-study-ubuntu.sh
server {
    listen 80;
    listen [::]:80;
    server_name $domain;

    location ^~ /.well-known/acme-challenge/ {
        root $webroot;
        try_files \$uri =404;
    }

    location / {
        $redirect
    }
}
NGINX
    if [[ "$1" != tls ]]; then
        return
    fi
    cat <<NGINX

server {
    listen 443 ssl;
    listen [::]:443 ssl;
    server_name $domain;

    ssl_certificate $certdir/fullchain.pem;
    ssl_certificate_key $certdir/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    client_max_body_size 64k;

    location / {
        proxy_pass http://127.0.0.1:$port;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_set_header X-Forwarded-For \$remote_addr;
        proxy_read_timeout 35s;
    }
}
NGINX
}

restore_nginx_config() {
    if [[ -f "$work/nginx-before.conf" ]]; then
        install -m 0644 "$work/nginx-before.conf" "$site"
    else
        rm -f -- "$site"
    fi
}

apply_nginx_config() {
    local validation
    rm -f -- "$work/nginx-before.conf"
    if [[ -f "$site" ]]; then
        cp -p -- "$site" "$work/nginx-before.conf"
    fi
    install -m 0644 "$work/nginx-candidate.conf" "$site.tmp"
    mv -T -- "$site.tmp" "$site"
    if ! validation=$(nginx -t 2>&1) ||
        grep -Fq "conflicting server name \"$domain\"" <<< "$validation"; then
        restore_nginx_config
        printf '%s\n' "$validation" >&2
        return 1
    fi
    if ! nginx -s reload; then
        restore_nginx_config
        nginx -t && nginx -s reload
        return 1
    fi
}

wait_for_nginx_response() {
    local url=$1 resolution=$2 expected=$3 attempt
    for attempt in {1..16}; do
        if curl -fsS --noproxy "$domain" --max-time 2 --resolve "$resolution" \
            -o "$work/nginx-probe-response" "$url" 2>"$work/nginx-probe-error" &&
            cmp -s "$work/nginx-probe-response" "$expected"; then
            return 0
        fi
        if (( attempt < 16 )); then
            sleep 0.5
        fi
    done
    if [[ -s "$work/nginx-probe-error" ]]; then
        cat "$work/nginx-probe-error" >&2
    fi
    return 1
}

verify_nginx_acme() {
    local marker path
    marker=$(python3 -c 'import secrets; print(secrets.token_hex(12))')
    path="$webroot/.well-known/acme-challenge/$marker"
    printf '%s' "$marker" > "$work/acme-expected"
    install -m 0644 "$work/acme-expected" "$path"
    if wait_for_nginx_response "http://$domain/.well-known/acme-challenge/$marker" \
        "$domain:80:127.0.0.1" "$work/acme-expected"; then
        rm -f -- "$path"
        printf 'Nginx is serving the ACME verification file for %s.\n' "$domain"
        return 0
    fi

    printf 'Nginx did not serve the ACME file for %s after the reload wait.\n' "$domain" >&2
    nginx -T 2>&1 | grep -nE 'server_name.*study\.xjhuang\.com|rider-study-acme|rider-study-xjhuang\.conf' >&2 || true
    if command -v namei >/dev/null; then
        namei -l "$path" >&2 || true
    fi
    rm -f -- "$path"
    return 1
}

enable_https() {
    local domain=study.xjhuang.com
    local site=/etc/nginx/conf.d/rider-study-xjhuang.conf
    local webroot=/var/www/rider-study-acme
    local certdir="/etc/letsencrypt/live/$domain"
    local config

    if ! getent ahostsv4 "$domain" >/dev/null; then
        printf 'The backend is ready. Add the A record for %s, then rerun with --https.\n' "$domain" >&2
        return 1
    fi
    config=$(nginx -T 2>&1)
    if ! grep -Eq '^[[:space:]]*include[[:space:]]+/etc/nginx/conf\.d/\*\.conf[[:space:]]*;' <<< "$config"; then
        printf '%s\n' 'Nginx does not include /etc/nginx/conf.d/*.conf; the existing configuration needs review.' >&2
        return 1
    fi
    if [[ -e "$site" ]] && ! grep -Fxq '# Managed by install-rider-study-ubuntu.sh' "$site"; then
        printf 'Existing site configuration at %s needs review.\n' "$site" >&2
        return 1
    fi

    if ! command -v certbot >/dev/null; then
        apt-get update
        apt-get install -y --no-install-recommends certbot
    fi
    install -d -m 0755 "$webroot" "$webroot/.well-known" "$webroot/.well-known/acme-challenge"
    if [[ -s "$certdir/fullchain.pem" && -s "$certdir/privkey.pem" ]]; then
        write_nginx_config tls > "$work/nginx-candidate.conf"
    else
        write_nginx_config http > "$work/nginx-candidate.conf"
    fi
    apply_nginx_config
    verify_nginx_acme

    certbot certonly --webroot -w "$webroot" -d "$domain" --cert-name "$domain" \
        --keep-until-expiring --deploy-hook 'nginx -t && nginx -s reload'
    write_nginx_config tls > "$work/nginx-candidate.conf"
    apply_nginx_config

    curl -fsS --noproxy 127.0.0.1 --max-time 3 "http://127.0.0.1:$port/api/study/config" -o "$work/study-config.json"
    if ! wait_for_nginx_response "https://$domain/api/study/config" "$domain:443:127.0.0.1" "$work/study-config.json"; then
        printf 'The local HTTPS virtual host for %s did not return the study configuration.\n' "$domain" >&2
        return 1
    fi
    printf 'HTTPS verified on this server at https://%s/\n' "$domain"
}

wait_for_study
if [[ "${1:-}" == --https ]]; then
    enable_https
fi
