#!/usr/bin/env bash
# ./deploy-paris.sh            install in the free slot, check, switch (no downtime)
# ./deploy-paris.sh rollback   back to the previous version
set -euo pipefail
cd "$(dirname "$0")"
H=streetsoflife.15-237-116-247.sslip.io
OLD="streetphotomap.15-237-116-247.sslip.io streeteye.15-237-116-247.sslip.io"   # earlier addresses, they send visitors to the new one
SSH="$HOME/mamaboon.sh"

if [ "${1:-}" != rollback ]; then
  node test.mjs
  tar -czf - server.mjs public | $SSH 'cat > /tmp/streeteye-new.tgz'
fi

$SSH "sudo bash -s -- '$H' '${1:-deploy}' '$OLD'" <<'REMOTE'
set -euo pipefail
H=$1; MODE=$2; OLD=$3; APP=/opt/streeteye; DATA=/var/lib/streeteye; BK=/var/backups/streeteye; ACME=/var/www/streeteye
UP=/etc/nginx/streeteye.port; SITE=/etc/nginx/sites-available/streeteye
ok() { for _ in $(seq 40); do curl -m 2 -fsS "http://127.0.0.1:$1/api/health" >/dev/null 2>&1 && return 0; sleep 0.25; done; return 1; }
test_nginx() { nginx -t 2>/tmp/streeteye-nginx.log || { cat /tmp/streeteye-nginx.log; return 1; }; }
to() { # switch nginx to a port; put the old setting back if nginx refuses it
  cp -p $UP $UP.old 2>/dev/null || true; echo "proxy_pass http://127.0.0.1:$1;" > $UP
  if test_nginx; then systemctl reload nginx; else [ -f $UP.old ] && mv $UP.old $UP; exit 1; fi; }
CUR=$(grep -oE '441[12]' $UP 2>/dev/null || true); NEW=4411; [ "$CUR" = 4411 ] && NEW=4412

if [ "$MODE" = rollback ]; then
  [ -n "$CUR" ] && [ -f $APP/$NEW/server.mjs ] || { echo "No previous version."; exit 1; }
  systemctl start streeteye@$NEW; ok $NEW || { echo "The previous version does not answer; nothing changed."; exit 1; }
  to $NEW; echo "Back on port $NEW."; exit 0
fi

# first install: never take a port that another program uses
if [ -z "$CUR" ] && ss -ltnH | grep -qE ':441[12] '; then echo "Port 4411 or 4412 is already used."; exit 1; fi
install -d -m 755 $APP $ACME
id streeteyeapp >/dev/null 2>&1 || useradd --system --home-dir $DATA --shell /usr/sbin/nologin streeteyeapp
install -d -m 700 -o streeteyeapp -g streeteyeapp $DATA; install -d -m 700 $BK
if [ -f $DATA/streeteye.db ]; then # a clean copy of the data before every new version, the last 14 are kept
  rm -f $DATA/copy.db; runuser -u streeteyeapp -- /usr/bin/node --disable-warning=ExperimentalWarning -e "new (require('node:sqlite').DatabaseSync)('$DATA/streeteye.db').exec(\"VACUUM INTO '$DATA/copy.db'\")"
  tar -C $DATA -czf $BK/$(date +%Y%m%d-%H%M%S).tgz copy.db key admin.json; rm $DATA/copy.db; ls -1t $BK/*.tgz | tail -n +15 | xargs -r rm --
fi
cat > /etc/systemd/system/streeteye@.service <<U
[Unit]
Description=StreetEye photo map, port %i
After=network.target
[Service]
User=streeteyeapp
WorkingDirectory=$APP/%i
Environment=PORT=%i HOST=127.0.0.1 DATA_DIR=$DATA SITE_URL=https://$H
ExecStart=/usr/bin/node --disable-warning=ExperimentalWarning server.mjs
Restart=on-failure
Nice=5
MemoryMax=200M
NoNewPrivileges=yes
ProtectSystem=strict
ReadWritePaths=$DATA
ProtectHome=yes
PrivateTmp=yes
[Install]
WantedBy=multi-user.target
U
systemctl daemon-reload
systemctl stop streeteye@$NEW 2>/dev/null || true   # the idle slot, never the live one
rm -rf $APP/$NEW; mkdir $APP/$NEW; tar -xzf /tmp/streeteye-new.tgz -C $APP/$NEW --no-same-owner; rm /tmp/streeteye-new.tgz; chmod -R a+rX $APP/$NEW
systemctl enable -q --now streeteye@$NEW
ok $NEW || { journalctl -u streeteye@$NEW -n 20 --no-pager; systemctl disable -q --now streeteye@$NEW; echo "New version does not answer; nothing switched."; exit 1; }

if [ ! -f /etc/letsencrypt/live/$H/fullchain.pem ]; then
  TMP=/etc/nginx/sites-enabled/streeteye-cert # beside the live site, which keeps answering
  printf 'server {\n listen 80; listen [::]:80;\n server_name %s;\n location ^~ /.well-known/acme-challenge/ { root %s; }\n location / { return 404; }\n}\n' $H $ACME > $TMP
  test_nginx || { rm $TMP; exit 1; }
  systemctl reload nginx; sleep 1
  certbot certonly --webroot -w $ACME -d $H --non-interactive --quiet --deploy-hook 'systemctl reload nginx' || { rm $TMP; systemctl reload nginx; echo "Certificate refused."; exit 1; }
  rm $TMP
fi
[ -f $UP ] || echo "proxy_pass http://127.0.0.1:$NEW;" > $UP
cp -p $SITE $SITE.old 2>/dev/null || true
cat > $SITE <<N
# StreetEye, written by deploy-paris.sh
server {
    listen 80; listen [::]:80;
    server_name $H $OLD;
    location ^~ /.well-known/acme-challenge/ { root $ACME; }
    location / { return 301 https://\$host\$request_uri; }
}
server {
    listen 443 ssl; listen [::]:443 ssl;
    server_name $H;
    ssl_certificate /etc/letsencrypt/live/$H/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/$H/privkey.pem;
    include /etc/letsencrypt/options-ssl-nginx.conf;
    server_tokens off;
    add_header Strict-Transport-Security "max-age=31536000" always;
    location / {
        include $UP;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }
}
N
for o in $OLD; do if [ -f /etc/letsencrypt/live/$o/fullchain.pem ]; then cat >> $SITE <<N
server {
    listen 443 ssl; listen [::]:443 ssl;
    server_name $o;
    ssl_certificate /etc/letsencrypt/live/$o/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/$o/privkey.pem;
    include /etc/letsencrypt/options-ssl-nginx.conf;
    server_tokens off;
    return 301 https://$H\$request_uri;
}
N
fi; done
ln -sf $SITE /etc/nginx/sites-enabled/streeteye
test_nginx || { mv $SITE.old $SITE; exit 1; }
rm -f $SITE.old; to $NEW
echo "Live on port $NEW. Previous: ${CUR:-none}."
REMOTE

[ "$(curl -m 10 -fsS "https://$H/api/health")" = '{"ok":true}' ] && echo "https://$H answers."
