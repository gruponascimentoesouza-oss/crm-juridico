# CRM Jurídico Real v1

Sistema CRM jurídico com:
- Login por usuário
- Admin e colaboradores
- Leads por carteira individual
- Funil geral compartilhado
- Esteira automática de 5 dias
- Contratos fechados
- Contratos assinados
- Upload de documentos
- API Node.js + Express
- Banco PostgreSQL + Prisma
- Front-end React + Vite

## Estrutura

```txt
crm_juridico_real_v1/
  backend/
  frontend/
```

## Como rodar localmente

### 1. Banco de dados

Crie um banco PostgreSQL e coloque a URL no arquivo:

```txt
backend/.env
```

Exemplo:

```env
DATABASE_URL="postgresql://usuario:senha@localhost:5432/crm_juridico"
JWT_SECRET="troque_essa_chave_em_producao"
PORT=4000
```

### 2. Back-end

```bash
cd backend
npm install
npx prisma migrate dev --name init
npm run seed
npm run dev
```

A API irá rodar em:

```txt
http://localhost:4000
```

### 3. Front-end

```bash
cd frontend
npm install
npm run dev
```

O sistema irá abrir em:

```txt
http://localhost:5173
```

## Acessos iniciais

Admin:

```txt
admin@escritorio.com
123456
```

Vendedor:

```txt
vendedor@escritorio.com
123456
```

## Regra da esteira

- O lead fica com o colaborador que cadastrou por 5 dias corridos.
- Depois de vencido, o lead passa automaticamente para o Funil Geral.
- O sistema também faz essa verificação ao consultar os leads.
- Existe um job diário configurado no back-end.

## Observação importante

Essa é a base profissional do CRM. Para colocar em produção:
- hospedar o backend;
- hospedar o frontend;
- usar PostgreSQL em nuvem;
- configurar domínio;
- configurar HTTPS;
- trocar o JWT_SECRET.
