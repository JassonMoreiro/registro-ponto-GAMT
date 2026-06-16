const PLANILHA_ID = '1OaLbmkmJVsJ7QOBwtTbDLy7afPpNsUzBhqHvrQhOftk';
const LIMITE_HORAS = 20;

function doGet() {
  return HtmlService.createTemplateFromFile('index')
    .evaluate()
    .setTitle('GAMT - Registro de Ponto')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function doPost(e) {

  try {

    const dados = JSON.parse(e.postData.contents);

    const resposta = registrarPonto({
      id: dados.id,
      clientRequestId: dados.clientRequestId || ""
    });

    return ContentService
      .createTextOutput(JSON.stringify(resposta))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (erro) {

    return ContentService
      .createTextOutput(JSON.stringify({
        sucesso: false,
        mensagem: erro.toString()
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function registrarPonto(dados) {

  const ss = SpreadsheetApp.openById(PLANILHA_ID);

  const sheetCadastro = ss.getSheetByName("CADASTRO");
  const sheetPonto = ss.getSheetByName("PONTO");

  const cpfLimpo = String(dados.id).replace(/\D/g, "");

  if (cpfLimpo.length !== 11) {
    return {
      sucesso: false,
      mensagem: "CPF inválido."
    };
  }

  //------------------------------------
  // BUSCA CADASTRO
  //------------------------------------

  const cadastro = sheetCadastro.getDataRange().getValues();

  let nomeCompleto = "";

  for (let i = 1; i < cadastro.length; i++) {

    const cpfCadastro = String(cadastro[i][1])
      .replace(/\D/g, "");

    if (cpfCadastro === cpfLimpo) {

      nomeCompleto = cadastro[i][2];
      break;
    }
  }

  if (!nomeCompleto) {

    return {
      sucesso: false,
      mensagem: "CPF não cadastrado."
    };
  }

  //------------------------------------
  // DATA/HORA
  //------------------------------------

  const agora = new Date();

  const hoje = Utilities.formatDate(
    agora,
    "GMT-3",
    "dd/MM/yyyy"
  );

  const hora = Utilities.formatDate(
    agora,
    "GMT-3",
    "HH:mm:ss"
  );

  //------------------------------------
  // BUSCA ÚLTIMO REGISTRO
  //------------------------------------

  const registros = sheetPonto
    .getDataRange()
    .getValues();

  let tipo = "ENTRADA";
  let observacao = "";

  let ultimoRegistro = null;

  for (let i = registros.length - 1; i >= 1; i--) {

    const cpfRegistro = String(registros[i][4])
      .replace(/\D/g, "");

    if (cpfRegistro === cpfLimpo) {

      ultimoRegistro = {
        tipo: registros[i][3],
        timestamp: new Date(registros[i][5])
      };

      break;
    }
  }

  //------------------------------------
  // REGRA DE TURNO
  //------------------------------------

  if (ultimoRegistro) {

    const diferencaHoras =
      (agora.getTime() -
        ultimoRegistro.timestamp.getTime()) /
      (1000 * 60 * 60);

    if (ultimoRegistro.tipo === "ENTRADA") {

      if (diferencaHoras <= LIMITE_HORAS) {

        tipo = "SAÍDA";

      } else {

        tipo = "ENTRADA";
        observacao = "ESQUECEU DE BATER";
      }

    } else {

      tipo = "ENTRADA";
    }
  }

  //------------------------------------
  // GRAVA PONTO
  //------------------------------------

  sheetPonto.appendRow([
    nomeCompleto, // A
    hoje,         // B
    hora,         // C
    tipo,         // D
    cpfLimpo,     // E
    agora,        // F
    "",           // G (foto removida)
    observacao    // H
  ]);

  //------------------------------------
  // RETORNO
  //------------------------------------

  const primeiroNome = nomeCompleto.split(" ")[0];

  return {
    sucesso: true,
    nome: primeiroNome,
    tipo: tipo,
    hora: hora,
    mensagemPersonalizada:
      tipo === "ENTRADA"
        ? `Eita! ${primeiroNome}, Entrada confirmada!`
        : `Valeu! ${primeiroNome}, Saída confirmada!`
  };
}