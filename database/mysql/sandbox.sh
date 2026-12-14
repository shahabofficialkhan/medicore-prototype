#!/bin/bash
# Private, disposable local instance. No connection to the system server.
set -eu
umask 077
case "${1:-}" in
  init)
    root=$(mktemp -d /tmp/swcare.XXXXXXXX)
    echo "$root"
    mkdir "$root/data" "$root/files"
    mysqld --no-defaults --initialize-insecure --datadir="$root/data" --secure-file-priv="$root/files" --log-error="$root/log"
    ;;
  start|stop)
    root=${2:?provide the directory printed at init}
    [[ "$root" =~ ^/tmp/swcare\.[a-zA-Z0-9]+$ && -O "$root" && ! -L "$root" && -d "$root/data/mysql" ]] || exit 2
    if [[ "$1" == stop ]]; then
      exec mysqladmin --no-defaults --no-login-paths -uroot --protocol=SOCKET --socket="$root/mysql.sock" shutdown
    fi ;;
  *) echo "usage: $0 init | start DIR | stop DIR" >&2; exit 2 ;;
esac
exec mysqld --no-defaults --datadir="$root/data" --socket="$root/mysql.sock" --pid-file="$root/pid" --log-error="$root/log" --skip-networking --mysqlx=OFF --secure-file-priv="$root/files" --daemonize
