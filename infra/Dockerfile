FROM python:3.13-alpine
RUN apk add --no-cache openssh-server openssh-keygen nginx sudo curl \
 && adduser -D -s /bin/sh student \
 && passwd -d student \
 && echo 'student ALL=(ALL) NOPASSWD: ALL' > /etc/sudoers.d/student \
 && chmod 440 /etc/sudoers.d/student
COPY start.sh /start.sh
ENTRYPOINT ["/bin/sh", "/start.sh"]
