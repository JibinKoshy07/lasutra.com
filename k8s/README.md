# Running LASUTRA on k3s

Manifests live in [`yaml/k8s.yml`](yaml/k8s.yml) (namespace, config, PVCs,
PostgreSQL, API, web, ingress). Secrets come from a separate file.

This assumes the **k3s defaults**: the `traefik` ingress class and the
`local-path` storage class. Images are built from `./backend` and `./frontend`.

```
Browser -> Ingress (traefik) --+-- /            --> web (nginx :80)   storefront + admin
                               +-- /api         --> api (:4000)  --> db (:5432)
                               +-- /uploads     --> api (:4000)
```

Host `lasutra.com`: the app is served at `/` and the API at `/api` (plus
`/uploads` for product images). Traefik serves it on 80/443; the backend
Services stay ClusterIP (no fixed NodePort).

---

## 1. Build the images

```bash
docker build -t jibu07/lasutra-api:1.1 ./backend
docker build -t jibu07/lasutra-web:1.1 ./frontend
```

## 2. Make them available to k3s (choose one)

**A. Push to a registry** (best for multi-node):

```bash
docker push jibu07/lasutra-api:1.1
docker push jibu07/lasutra-web:1.1
```

If the registry is private, add an `imagePullSecret` to both Deployments.

**B. Import straight into k3s containerd** (single node, no registry):

```bash
docker save jibu07/lasutra-api:1.1 jibu07/lasutra-web:1.1 | sudo k3s ctr images import -
sudo k3s ctr images ls | grep lasutra
```

The Deployments use `imagePullPolicy: IfNotPresent`, so imported images are used.

## 3. Configure

1. Edit `yaml/k8s.yml` -> ConfigMap `lasutra-config`:
   - `API_PUBLIC_URL`, `ALLOWED_ORIGINS`, `ADMIN_EMAIL` -> your real domain.
   - Update the `Ingress` `host:` entries to match.
2. Create the Secret:

```bash
cp k8s/secret.example.yaml k8s/secret.yaml
# edit DB_PASSWORD / JWT_SECRET / ADMIN_PASSWORD
```

## 4. Deploy

```bash
# creates the namespace + all objects (pods wait until the secret exists)
kubectl apply -f k8s/yaml/k8s.yml

# then provide the secret; the pods start as soon as it exists
kubectl apply -f k8s/secret.yaml
```

Watch it come up:

```bash
kubectl -n lasutra get pods -w
kubectl -n lasutra logs deploy/api -f      # migrations + seed run here on first boot
kubectl -n lasutra get ingress
```

## 5. Access the site

- **With DNS:** point `lasutra.in` / `www.lasutra.in` at a k3s node IP, then open
  `http://lasutra.in` (or `https://` once TLS is configured).
- **Without DNS:** use port-forward:

```bash
kubectl -n lasutra port-forward svc/web 8080:80
# open http://localhost:8080
```

Storefront: `/` - Admin console: `/admin/`

## 6. Admin login

- Email: `ADMIN_EMAIL` from the ConfigMap (default `admin@lasutra.in`).
- Password: `ADMIN_PASSWORD` from the Secret.
- The admin is created **only on first boot**. Changing `ADMIN_PASSWORD` later
  does **not** change an existing admin's password (reset via the DB or a fresh
  `db-data` volume).

## 7. Updating / redeploying

Build and publish a **new tag** (e.g. `:1.1`), update the `image:` fields, then:

```bash
kubectl apply -f k8s/yaml/k8s.yml
```

Reusing the same tag with `IfNotPresent` requires a restart to pick up a newly
imported image:

```bash
kubectl -n lasutra rollout restart deploy/api deploy/web
```

## 8. Reset the database (fresh seed)

```bash
kubectl -n lasutra scale deploy/api --replicas=0
kubectl -n lasutra scale deploy/db  --replicas=0
kubectl -n lasutra delete pvc db-data
kubectl -n lasutra scale deploy/db  --replicas=1
kubectl -n lasutra scale deploy/api --replicas=1
```

Migrations and the t-shirt seed run again when the API pod starts.

## Notes / constraints

- **Keep `api` at 1 replica**: it runs migrations + seed at startup.
- PVCs use `local-path`, which is node-local; this is a single-node setup. For a
  real cluster use a shared StorageClass (e.g. Longhorn) and update
  `storageClassName`.
- **TLS:** install cert-manager, then uncomment the `tls:` block and the
  `cert-manager.io/cluster-issuer` annotation in the Ingress.
- Changing the domain requires updating **both** the ConfigMap
  (`API_PUBLIC_URL`, `ALLOWED_ORIGINS`) and the Ingress `host`.
