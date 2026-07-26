#!/bin/bash
echo "🚀 Starting LearnVault – Student Resource Portal"
echo ""
echo "📋 Demo accounts:"
echo "   Admin:   admin / admin123  (admin panel at /admin/)"
echo "   Teacher: mspriya / demo1234"
echo "   Student: rahul_student / demo1234"
echo ""
echo "🌐 Opening at: http://127.0.0.1:8000"
echo ""
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
