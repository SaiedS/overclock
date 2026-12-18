# Overclock — image statique (nginx sans droits root). Construire : docker build -f deploy/Dockerfile -t overclock .
FROM nginxinc/nginx-unprivileged:1.27-alpine
COPY deploy/nginx-docker.conf /etc/nginx/conf.d/default.conf
COPY index.html /usr/share/nginx/html/
COPY src /usr/share/nginx/html/src
EXPOSE 8080
