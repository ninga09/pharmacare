# Deployment Guide: SmileFlow Dental Suite

This guide will help you install your application on a home-made server and make it accessible from anywhere using your own domain.

## Prerequisites

1.  **A Server**: A spare PC, Raspberry Pi (4+), or any hardware running Linux (Ubuntu Server recommended).
2.  **Domain Name**: A domain (e.g., `yourclinic.com`) purchased from a registrar like Namecheap, Google Domains, or Cloudflare.
3.  **Cloudflare Account**: (Free) Highly recommended for secure internet access without opening ports on your router.

---

## Step 1: Install Docker on your Server

On your server (Linux), run:
```bash
# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Install Docker Compose
sudo apt-get install docker-compose-plugin
```

## Step 2: Prepare the Code

1.  Copy your project folder (`dental-care`) to the server.
2.  Ensure you have a `.env` file in the `backend/` folder (use `.env.example` as a template). Update `ALLOWED_HOSTS` to include your domain.

## Step 3: Launch with Docker Compose

Run this command from the root of the project:
```bash
docker compose up -d --build
```
This will build and start:
- **Database**: Postgres
- **Cache**: Redis
- **Backend**: Django (Gunicorn)
- **Frontend**: React (Nginx)

## Step 4: Access Anywhere (Cloudflare Tunnel)

Instead of complex "Port Forwarding" which is insecure, use **Cloudflare Tunnels**.

1.  **Install cloudflared**:
    Follow the [official guide](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/install-and-setup/tunnel-guide/remote/) to install `cloudflared` on your server.
2.  **Create a Tunnel**:
    In the Cloudflare Dashboard, go to **Zero Trust** -> **Networks** -> **Tunnels**.
3.  **Create a Connector**:
    - Choose "Cloudflared".
    - Name it "home-server".
    - Copy the installation command to your server.
4.  **Add Public Hostnames**:
    - Add a hostname: `app.yourdomain.com` -> Service: `http://localhost:80` (Frontend)
    - Add a hostname: `api.yourdomain.com` -> Service: `http://localhost:8000` (Backend)

Now, visiting `app.yourdomain.com` will securely route through Cloudflare's global network to your home server!

---

## Important Production Notes

1.  **Security**: Change the database passwords in `docker-compose.yml`.
2.  **Database Migration**: The first time you run it, you may need to run migrations:
    ```bash
    docker compose exec backend python manage.py migrate
    docker compose exec backend python manage.py createsuperuser
    ```
3.  **Frontend API URL**: Ensure your frontend is built with the correct `VITE_API_URL` pointing to your domain (e.g., `https://api.yourdomain.com`).
