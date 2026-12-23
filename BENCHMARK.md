# Benchmark — API sans cache (référence)

Mesures de l'API NestJS + Prisma + PostgreSQL **avant** l'ajout du cache Redis.
Elles serviront de point de comparaison.

| Scénario | URL | Req/s | p50 | p99 | Requêtes SQL |
|---|---|---|---|---|---|
| 1. Liste simple | `/events` | 1220 | 40 ms | 50 ms | 2 |
| 2. Liste filtrée | `/events?city=Paris&page=5&limit=50` | 522 | 95 ms | 103 ms | 2 |
| 3. Liste avec relations | `/events?city=Paris&page=5&limit=50&withDetails=true` | 229 | 216 ms | 272 ms | 4 |
| 4. Détail | `/events/874d7d76-563e-45d1-a69c-6765971d68a2` | 1138 | 43 ms | 53 ms | 3 |

Chaque ligne est le lancer du milieu (classé par req/s) sur 3 lancers, après un lancer d'échauffement non compté. Aucune erreur, aucune réponse non-2xx.

## Détail des 3 lancers

| Scénario | Lancer 1 | Lancer 2 (retenu) | Lancer 3 |
|---|---|---|---|
| 1. Liste simple | 1142 req/s, p99 56 ms | 1220 req/s, p99 50 ms | 1230 req/s, p99 49 ms |
| 2. Liste filtrée | 520 req/s, p99 107 ms | 522 req/s, p99 103 ms | 522 req/s, p99 104 ms |
| 3. Liste avec relations | 227 req/s, p99 269 ms | 229 req/s, p99 272 ms | 230 req/s, p99 257 ms |
| 4. Détail | 1137 req/s, p99 53 ms | 1138 req/s, p99 53 ms | 1162 req/s, p99 52 ms |

## Méthode

- Outil : autocannon, 50 connexions, 20 secondes par lancer.
- API compilée (`nest build`) et lancée avec `node dist/main`, sans mode watch.
- Logs de requêtes Prisma **désactivés** pendant les mesures (ils ralentissent l'API).
- Requêtes SQL comptées séparément : logs Prisma activés, un seul appel par URL.
- Base : 10 000 événements, 50 organisateurs, 30 000 billets (voir `prisma/seed.ts`).

## Environnement

- Windows 11, Intel Core i7-1370P (20 threads logiques), 32 Go de RAM.
- Node.js v24.21.0.
- PostgreSQL 19.0 dans Docker (`compose.yml`), sur la même machine que l'API et autocannon.
- Le client de charge et l'API se partagent le même processeur : les valeurs absolues dépendent de la machine, seuls les écarts entre scénarios et avant/après cache comptent.
