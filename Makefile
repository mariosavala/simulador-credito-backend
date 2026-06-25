# Variables de configuración
DOCKER_USER=mariosavala25
IMAGE_NAME=prod-backendsimulador-credito
IMAGE_TAG=v1.0.0

# Construir la imagen
build:
	docker build -t $(IMAGE_NAME):$(IMAGE_TAG) .

# Etiquetar la imagen para Docker Hub
tag:
	docker tag $(IMAGE_NAME):$(IMAGE_TAG) $(DOCKER_USER)/$(IMAGE_NAME):$(IMAGE_TAG)

# Subir la imagen a Docker Hub
push: tag
	docker push $(DOCKER_USER)/$(IMAGE_NAME):$(IMAGE_TAG)

# Comando rápido para todo
deploy: build push

#EJECUTAR COMO  ->  make deploy
