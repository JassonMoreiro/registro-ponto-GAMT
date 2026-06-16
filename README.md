# GAMT - Registro de Ponto (Arraiá do GAMT) 🎉

Sistema para **registro de ponto com validação de CPF e lógica de entrada/saída**, usando **Google Apps Script + Google Sheets** e uma interface web com **detecção de rosto (face-api.js)**, **voz de confirmação** e **fila offline** (para registrar mesmo sem internet).

> Repositório: https://github.com/JassonMoreiro/registro-ponto-GAMT.git

---

## 📌 Funcionalidades

- Interface web para registro de ponto.
- Detecção de rosto (opcional/auxiliar) com câmera do navegador.
- Entrada/saída definida automaticamente com regra de “turno”:
  - Se o último registro do CPF foi **ENTRADA** e passou menos de **20h**, o próximo vira **SAÍDA**.
  - Se passou do limite, o próximo vira **ENTRADA** com observação “ESQUECEU DE BATER”.
- Registro no Google Sheets (appendRow).
- Funcionamento mesmo com internet instável:
  - Quando offline, as entradas são guardadas em `localStorage`.
  - Ao voltar a internet, a fila é sincronizada.
- Toasts de feedback (Toastify) + narração (Speech Synthesis).
- Cadastro via Google Forms (iframe).

---

## 🧮 Como funciona (visão geral)

### Front-end (`index.html`)

1. Abre a câmera (via `getUserMedia`).
2. Faz detecção de rosto com `face-api.js`.
3. Usuário digita o CPF e clica em **REGISTRAR PONTO**.
4. Se houver internet, envia `POST` para o endpoint do Apps Script.
5. Se estiver offline (ou houver falha de conexão):
   - salva na fila offline e envia quando a rede voltar.

### Back-end (`code.gs`)

- `doGet()` renderiza o HTML.
- `doPost(e)` recebe o CPF (id) e um `clientRequestId`.
- O script:
  1. Valida CPF (apenas números, precisa ter **11 dígitos**).
  2. Busca o nome no sheet **CADASTRO**.
  3. Procura o último registro do CPF no sheet **PONTO**.
  4. Aplica a lógica de alternância Entrada/Saída usando `LIMITE_HORAS = 20`.
  5. Grava a linha no sheet **PONTO**.
  6. Retorna JSON com sucesso/erro e mensagem.

---

## 🗂️ Estrutura do projeto

- `index.html`
  - Interface do usuário.
  - Integra com a API do Apps Script.
  - Câmera + face detection.
  - Fila offline + feedback ao usuário.
- `code.gs`
  - Apps Script (Google Apps Script).
  - Lógica de registro e escrita no Google Sheets.

---

## 🛠️ Pré-requisitos

- Conta Google.
- Google Sheets com as abas:
  - `CADASTRO`
  - `PONTO`
- Um Google Apps Script publicado como **Web App**.
- Acesso à planilha via ID no `code.gs`.

---

## ⚙️ Configuração

### 1) Google Sheets

No `code.gs`, existe a constante:

```js
const PLANILHA_ID = '1OaLbmkmJVsJ7QOBwtTbDLy7afPpNsUzBhqHvrQhOftk';
```

> Troque pelo ID real da sua planilha.

**CADASTRO** (layout esperado no script):
- Coluna B: CPF
- Coluna C: Nome completo

O script faz:
- `cadastro[i][1]` → CPF
- `cadastro[i][2]` → nome

**PONTO** (layout esperado no script):
- Coluna A: nome
- Coluna B: data (dd/MM/yyyy)
- Coluna C: hora (HH:mm:ss)
- Coluna D: tipo (ENTRADA/SAÍDA)
- Coluna E: CPF
- Coluna F: timestamp Date (usado para cálculo de diferença de horas)
- Coluna G: (foto, atualmente vazia)
- Coluna H: observação

---

### 2) Apps Script (`code.gs`)

- Defina `PLANILHA_ID`.
- Ajuste o limite do turno (se necessário):

```js
const LIMITE_HORAS = 20;
```

- Publique como Web App.

No `index.html`, existe a constante:

```js
const API_URL = "https://script.google.com/macros/s/AKfycbzQn1PeW01-TAwncp_G7Ws8CkZfM0ieVDw6eArAiJ1TwaUsDqeAsvFL5W1u0W_yE4azvw/exec";
```

> Troque pelo endpoint do seu Web App.

---

### 3) Cadastro de pessoas

O `index.html` já traz um iframe apontando para um Google Form (para cadastro).

Se você trocar o formulário, basta atualizar o `src`:

```html
<iframe
  src="https://docs.google.com/forms/d/e/SEU_FORM/viewform?embedded=true"
></iframe>
```

---

## 📱 Uso

1. Acesse o site hospedado pelo Apps Script.
2. Mostre o rosto para ajudar na indicação visual.
3. Digite o CPF.
4. Clique em **REGISTRAR PONTO**.
5. Ao confirmar, você recebe:
   - Toast de sucesso/erro
   - narração com Speech Synthesis

**Offline:** mesmo sem internet, o sistema grava em “pendências” e sincroniza quando voltar.

---

## 🧪 Logs e respostas

O `doPost` retorna JSON como, por exemplo:

```json
{
  "sucesso": true,
  "nome": "João",
  "tipo": "ENTRADA",
  "hora": "08:15:22",
  "mensagemPersonalizada": "Eita! João, Entrada confirmada!"
}
```

Em caso de erro:

```json
{
  "sucesso": false,
  "mensagem": "CPF inválido."
}
```

