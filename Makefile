IMAGE ?= ishakantony/cellar-oidc-test-app
TAG ?= latest
PLATFORMS ?= linux/amd64,linux/arm64

.PHONY: help test build compose-build up down logs image publish publish-local inspect

help:
	@printf '%s\n' \
		'Targets:' \
		'  make test           Run unit tests' \
		'  make build          Run Next.js production build' \
		'  make compose-build  Build the Compose image' \
		'  make up             Start with docker compose' \
		'  make down           Stop docker compose' \
		'  make logs           Follow app logs' \
		'  make image          Build local Docker image for this machine' \
		'  make publish        Build and push multi-arch image' \
		'  make publish-local  Build and load single-platform image locally' \
		'' \
		'Variables:' \
		'  IMAGE=ishakantony/cellar-oidc-test-app' \
		'  TAG=latest' \
		'  PLATFORMS=linux/amd64,linux/arm64'

test:
	npm test

build:
	npm run build

compose-build:
	IMAGE=$(IMAGE) TAG=$(TAG) docker compose build

up:
	IMAGE=$(IMAGE) TAG=$(TAG) docker compose up

down:
	docker compose down

logs:
	docker compose logs -f app

image:
	docker build -t $(IMAGE):$(TAG) .

publish:
	docker buildx build --platform $(PLATFORMS) -t $(IMAGE):$(TAG) --push .

publish-local:
	docker buildx build -t $(IMAGE):$(TAG) --load .

inspect:
	docker buildx imagetools inspect $(IMAGE):$(TAG)
