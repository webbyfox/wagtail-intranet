.PHONY: help run

.SILENT:

SHELL := bash -eou pipefail

ifeq ($(shell command -v docker-compose;),)
	COMPOSE := docker compose
else
	COMPOSE := docker-compose
endif

install: ## install the necessary local dev stuff
	poetry install --with dev \


makemigrations:
	$(COMPOSE) exec -u $(id -u):$(id -g) intranet ./manage.py makemigrations

migrate:
	$(COMPOSE) exec intranet ./manage.py migrate

up: ## build and bring the app stack up using docker compose
	$(COMPOSE) up --build --remove-orphans

down:
	$(COMPOSE) down
