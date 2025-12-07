# --------------------------------------------------
# Stage: Base - users and shared environment variables
# --------------------------------------------------
FROM python:3.13-alpine AS base

# add user to run the app
RUN addgroup -S wagtail && adduser -S wagtail -G wagtail

# expose HTTP port
EXPOSE 8000

# Force Python stdout and stderr streams to be unbuffered, not try to write .pyc, pip and poetry stuff
ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=on \
    POETRY_VERSION=1.8.3 \
    POETRY_VIRTUALENVS_IN_PROJECT=true \
    POETRY_NO_INTERACTION=1 \
    POETRY_HOME=/opt/poetry \
    VIRTUAL_ENV=/opt/venv

ENV PATH=$POETRY_HOME/bin:$VIRTUAL_ENV/bin:$PATH

# --------------------------------------------------
# Stage: Build - install the essentials
# --------------------------------------------------
FROM base AS build

RUN apk update --no-cache \
    && apk upgrade --no-cache \
    && apk add curl gcc libc-dev libffi-dev gettext \
    && rm -rf /var/cache/apk/*

WORKDIR /opt
RUN python -m venv $VIRTUAL_ENV

# Install Poetry
RUN curl -sSL https://install.python-poetry.org | python -

COPY pyproject.toml poetry.lock .

RUN poetry install --with server

# --------------------------------------------------
# Stage: Image - create the lean image
# --------------------------------------------------
FROM base AS main

# Root dir is ready-only, so bind /tmp to a read-write disk
VOLUME /tmp

COPY --from=build $VIRTUAL_ENV $VIRTUAL_ENV

WORKDIR /app

RUN chown wagtail:wagtail /app
RUN mkdir -p /app/staticfiles && chown -R wagtail:wagtail /app/staticfiles

COPY --chown=wagtail:wagtail . /app/
COPY --chown=wagtail:wagtail manage.py /app/.
COPY --chown=wagtail:wagtail docker/run.sh /app/docker/run.sh

USER wagtail

RUN ["chmod", "+x", "/app/docker/run.sh"]

# --------------------------------------------------
# Stage: Dev - create the unit test image
# --------------------------------------------------
FROM main AS dev

USER root

RUN apk add --no-cache bash curl gcc libc-dev libffi-dev gettext
RUN curl -sSL https://install.python-poetry.org | python -
COPY pyproject.toml poetry.lock .
RUN poetry install --with=dev

USER wagtail

