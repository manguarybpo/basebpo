# AgroFlow Pro

# ESPECIFICAÇÃO DO PROJETO: AGROBPO FLOW (SaaS BPO Financeiro & Gestão Agro)

## 1. Visão Geral do Produto

Plataforma SaaS de Gestão Financeira e BPO (Business Process Outsourcing) voltada para Pequenas e Médias Empresas (PMEs) de serviços/comércio, com uma Vertical Especializada para o Agronegócio (produtores rurais, fazendas e cooperativas).

## 2. Stack Tecnológica Recomendada

- Frontend: React (Vite), TypeScript, Tailwind CSS, shadcn/ui, Lucide Icons.

- Backend/Database: Supabase (PostgreSQL, Autenticação, RLS, Storage para anexos de notas/boletos).

- State Management: React Context (para persistência de cliente ativo) e TanStack Query (React Query).

## 3. Módulos e Funcionalidades Principais

### A. Contexto Global e Cockpit Multi-Cliente

- Seletor Global de Cliente no Header: Trava a navegação em um cliente ativo (Pessoa Física, Jurídica ou Produtor Rural), filtrando automaticamente todas as abas.

- Visão Cockpit Geral: Painel unificado para o operador de BPO acompanhar a saúde operacional de múltiplos clientes (pendências de conciliação, contas a vencer hoje, saldos consolidados).

### B. Lançamentos (Contas a Pagar e a Receber)

- Cadastro ágil com máscaras financeiras no padrão brasileiro (R$ 0,00 e DD/MM/YYYY).

- Cadastro de favorecidos/fornecedores "on-the-fly" direto no campo.

- Provisionamento recorrente de despesas fixas (energia, água, internet, IPTU, impostos).

- Provisionamento Indexado a Commodities (Módulo Agro): Permite lançar contratos em quantidade física (sacas de soja, milho, arrobas de boi) com conversão dinâmica em R$ baseada na cotação do dia.

- Visualização em Split-Screen com prévia de anexo (PDF/comprovante).

### C. Conciliação Bancária Inteligente

- Importador Híbrido: Suporte a arquivos `.ofx`, `.csv` e "Paste Zone" (caixa de texto para colar linhas de extrato copiadas do Excel).

- Painel de Conciliação em 2 Colunas:

  * Esquerda: Extrato bancário com filtros rápidos.

  * Direita: Sugestão de correspondência (1-clique), identificação automática de transferências entre contas do próprio cliente (Pix próprio) ou formulário in-line para criar e categorizar na hora.

  * Motor de Regras: Memoriza padrões de descrição para auto-conciliar lançamentos recorrentes (ex: rendimentos, tarifas).

### D. Gestão de Safras, Glebas & Centros de Custo

- Segmentação por Safra/Cultura/Talhão.

- Rateio Automático de Custos Indiretos: Distribuição proporcional de despesas compartilhadas (combustível, energia da sede) com base na área em hectares de cada lavoura.

### E. Fluxo de Caixa Projetado & Simulador "What-If"

- Gráficos e tabelas com curva de saldo diário, semanal e mensal.

- Simulação de cenários: impacto de oscilações nas cotações de commodities ou atrasos em recebimentos.

### F. DRE Gerencial com Drill-Down

- Demonstração do Resultado do Exercício interativa (clicar na linha de despesa/receita abre as transações de origem).

- Alternância de métricas: exibição em Reais (R$) ou convertida em Sacas por Hectare (sc/ha).

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://bscbpo.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/8d0571ae-2dc1-41ce-9a87-5c972fa95dca).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
