# Overclock — image statique (nginx). Construire : docker build -f deploy/Dockerfile -t overclock .
FROM nginx:1.27-alpine
COPY deploy/nginx-docker.conf /etc/nginx/conf.d/default.conf
COPY index.html LICENSE /usr/share/nginx/html/
COPY src /usr/share/nginx/html/src
EXPOSE 80
