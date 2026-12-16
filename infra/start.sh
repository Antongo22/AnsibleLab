set -eu
mkdir -p /home/student/.ssh /run/nginx
printf '%s\n' "$LAB_PUBLIC_KEY" > /home/student/.ssh/authorized_keys
chmod 700 /home/student/.ssh
chmod 600 /home/student/.ssh/authorized_keys
chown -R student:student /home/student/.ssh
ssh-keygen -A >/dev/null
exec /usr/sbin/sshd -D -e -o PasswordAuthentication=no -o KbdInteractiveAuthentication=no \
  -o PermitRootLogin=no -o AllowUsers=student -o AllowTcpForwarding=no \
  -o HostKey=/etc/ssh/ssh_host_ed25519_key
