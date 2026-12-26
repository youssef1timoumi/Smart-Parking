# Smart Parking · frontend

| Quoi | Fichiers | Servi par |
|---|---|---|
| **Console des microservices** : une page par entité, MVC côté navigateur | `shared/`, `auth/`, `overview/`, `clients/`, `cards/`, `visits/`, `payments/`, `devices/`, `nginx.conf` | conteneur `frontend` (nginx) de `backend/docker-compose.yml` → http://localhost:8080 |
| Ancien dashboard (site en ligne actuel) | `index.html`, `app.css`, `docs.html`, `mobile.html`, `qrcode.js` | l'ancien `backend/server.js` sur `/home` |

## Console : une entité = un dossier

```
shared/      api.js (gateway + JWT), layout.js (cadre, formulaires, tableaux, icônes), ui.css   Arij Abidi
auth/        login.html, users.html + users.model / view / controller                           Arij Abidi
overview/    santé des 6 services + chiffres clés                                               Arij Abidi
clients/     index.html + clients.model.js / clients.view.js / clients.controller.js           Med Mohamed Ammari
cards/       + cards.css (la carte MIFARE)                                                      Ali Sandli
visits/      journal de la barrière, actualisé toutes les 5 s                                   Asitou Diakite
payments/    totaux et historique (écrit depuis RabbitMQ)                                       Med Omar Selmi
devices/     bornes ESP32 (heartbeat, signal, auto-test) + nginx.conf                           Youssef Timoumi
```

- **M** `*.model.js` : appels à la gateway (`/api/...`) ; **V** `*.view.js` : affichage ; **C** `*.controller.js` : état et actions.
- Pas de framework, pas de build : modules ES servis tels quels. Modifier un fichier puis recharger la page.
