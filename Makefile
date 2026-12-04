COMPOSE = docker compose

.PHONY: up down logs ps migrate seed test app bash pshell reverb logs-reverb

up:            ## Demarre toute la stack
	$(COMPOSE) up -d --build

down:          ## Arrete la stack (garde les donnees)
	$(COMPOSE) down

down-v:        ## Arrete + efface les volumes (DB reset)
	$(COMPOSE) down -v

logs:          ## Logs de tous les services
	$(COMPOSE) logs -f

ps:            ## Etat des services
	$(COMPOSE) ps

app:           ## Shell dans le conteneur Laravel
	$(COMPOSE) exec app bash

tinker:        ## Laravel Tinker
	$(COMPOSE) exec app php artisan tinker

migrate:       ## Migrations + seeders
	$(COMPOSE) exec app php artisan migrate:fresh --seed

keygen:        ## Genere APP_KEY si besoin
	$(COMPOSE) exec app php artisan key:generate

test:          ## Suite Pest dans le conteneur
	$(COMPOSE) exec app php artisan test

logs-reverb:   ## Logs WebSocket Reverb
	$(COMPOSE) logs -f reverb
