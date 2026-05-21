@echo off
title Instalador e Inicializador - CRM Juridico
color 0A

echo ============================================
echo      CRM JURIDICO - ABERTURA AUTOMATICA
echo ============================================
echo.

echo Este arquivo deve ficar dentro da pasta principal do CRM,
echo a mesma pasta onde existem as pastas backend e frontend.
echo.

if not exist backend (
  echo ERRO: Nao encontrei a pasta backend.
  echo Coloque este arquivo na pasta principal do CRM.
  pause
  exit
)

if not exist frontend (
  echo ERRO: Nao encontrei a pasta frontend.
  echo Coloque este arquivo na pasta principal do CRM.
  pause
  exit
)

echo.
set /p DBPASS=Digite a senha do seu PostgreSQL: 

echo.
echo Criando arquivo backend\.env ...
(
echo DATABASE_URL="postgresql://postgres:%DBPASS%@localhost:5432/crm_juridico"
echo JWT_SECRET="crm_juridico_2026_sistema_real"
echo PORT=4000
) > backend\.env

echo.
echo Instalando dependencias do backend...
cd backend
call npm install

echo.
echo Gerando Prisma Client...
call npx prisma generate

echo.
echo Criando banco/tabelas com Prisma...
call npx prisma migrate dev --name init

echo.
echo Criando usuarios iniciais...
call npm run seed

cd ..

echo.
echo Instalando dependencias do frontend...
cd frontend
call npm install
cd ..

echo.
echo ============================================
echo Instalacao concluida.
echo Agora vou abrir o backend e o frontend.
echo ============================================
echo.

start "CRM Backend" cmd /k "cd backend && npm run dev"
timeout /t 5 /nobreak > nul

start "CRM Frontend" cmd /k "cd frontend && npm run dev"
timeout /t 5 /nobreak > nul

echo.
echo Abra no navegador:
echo http://localhost:5173
echo.
echo Login Admin:
echo admin@escritorio.com
echo 123456
echo.
echo Login Vendedor:
echo vendedor@escritorio.com
echo 123456
echo.

start http://localhost:5173

pause
