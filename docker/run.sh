#!/bin/sh
set -e -o pipefail

python manage.py migrate --no-input --no-color --traceback --skip-checks
python  manage.py shell -c "from django.contrib.auth import get_user_model; get_user_model().objects.create_superuser('admin', 'admin@example.com', 'password')"
gunicorn -b :8000 --workers 5 config.wsgi --log-level info --access-logfile - --error-logfile -