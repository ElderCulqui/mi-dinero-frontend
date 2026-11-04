.PHONY: help dev-up dev-down dev-ps dev-logs dev-shell prod-up prod-ps prod-logs deploy

COMPOSE_DEV  = docker compose -f docker-compose.dev.yml
COMPOSE_PROD = docker compose -f docker-compose.prod.yml
SVC ?= app

help: ## This help.
	@awk 'BEGIN {FS = ":.*?## "} /^[a-zA-Z_-]+:.*?## / {printf "\033[36m%-30s\033[0m %s\n", $$1, $$2}' $(MAKEFILE_LIST)

.DEFAULT_GOAL := help

dev-up: ## Levanta el frontend de desarrollo
	$(COMPOSE_DEV) up -d
dev-down: ## Apaga el frontend de desarrollo
	$(COMPOSE_DEV) down
dev-ps: ## Estado de los contenedores de desarrollo
	$(COMPOSE_DEV) ps
dev-logs: ## Logs de desarrollo
	$(COMPOSE_DEV) logs -f --tail=100 $(SVC)
dev-shell: ## Shell en el contenedor de desarrollo
	$(COMPOSE_DEV) exec $(SVC) sh

prod-up: ## Levanta el frontend de produccion
	$(COMPOSE_PROD) up -d --build
prod-ps: ## Estado de produccion
	$(COMPOSE_PROD) ps
prod-logs: ## Logs de produccion
	$(COMPOSE_PROD) logs -f --tail=100 $(SVC)
