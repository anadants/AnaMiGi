// UUIDs devem ser os mesmos que você usou no ESP32
const UUID_SERVICO = '12345678-1234-5678-1234-56789abcdef0';
const UUID_CARAC_LED = 'abcdefab-1234-5678-1234-56789abcdef1';

let dispositivo = null;
let servidorGatt = null;
let caractLed = null;
let estadoAtual = 0; // bitmask com 3 bits

const botaoConectar = document.getElementById('btnConnect');
const botaoAllOn = document.getElementById('btnAllOn');
const botaoAllOff = document.getElementById('btnAllOff');
const botoesToggle = document.querySelectorAll('.toggle');
const rotuloStatus = document.getElementById('status');

function ajustarUIConectado(conectado, nome = '') {
  botaoConectar.textContent = conectado ? 'Desconectar' : 'Conectar';
  botaoAllOn.disabled = !conectado;
  botaoAllOff.disabled = !conectado;
  botoesToggle.forEach(b => b.disabled = !conectado);
  rotuloStatus.textContent = conectado ? `Conectado${nome ? ' a ' + nome : ''}` : 'Desconectado';
}

function atualizarLEDsUI() {
  for (let i = 0; i < 3; i++) {
    const ledEl = document.getElementById('led' + i);
    const ligado = (estadoAtual >> i) & 1;
    ledEl.style.background = ligado ? [ "var(--green)", "var(--yellow)", "var(--red)" ][i] : "#444";
  }
}

function exigirWebBluetooth() {
  if (!('bluetooth' in navigator)) {
    alert('Este navegador não suporta Web Bluetooth. Use Chrome/Edge em HTTPS ou localhost.');
    throw new Error('Web Bluetooth não suportado');
  }
}

async function conectarOuDesconectar() {
  if (dispositivo?.gatt?.connected) {
    try { dispositivo.gatt.disconnect(); } catch {}
    aoDesconectar();
    return;
  }
  exigirWebBluetooth();
  try {
    dispositivo = await navigator.bluetooth.requestDevice({
      filters: [{ namePrefix: 'ESP32-FactoryLED' }], // ajuste para o nome do seu ESP32
      optionalServices: [UUID_SERVICO]
    });
    dispositivo.addEventListener('gattserverdisconnected', aoDesconectar);
    servidorGatt = await dispositivo.gatt.connect();
    const servico = await servidorGatt.getPrimaryService(UUID_SERVICO);
    caractLed = await servico.getCharacteristic(UUID_CARAC_LED);

    // tenta ler estado atual
    try {
      const val = await caractLed.readValue();
      if (val && val.byteLength >= 1) {
        estadoAtual = val.getUint8(0);
        atualizarLEDsUI();
      }
    } catch {}

    // habilita notificações
    try {
      await caractLed.startNotifications();
      caractLed.addEventListener('characteristicvaluechanged', (ev) => {
        estadoAtual = ev.target.value.getUint8(0);
        atualizarLEDsUI();
      });
    } catch {}

    ajustarUIConectado(true, dispositivo.name || '');
  } catch (erro) {
    console.error('Falha ao conectar:', erro);
    aoDesconectar();
  }
}

function aoDesconectar() {
  ajustarUIConectado(false);
  dispositivo = null;
  servidorGatt = null;
  caractLed = null;
  estadoAtual = 0;
  atualizarLEDsUI();
}

async function escreverEstado(novoEstado) {
  if (!caractLed) return;
  estadoAtual = novoEstado & 0x07;
  atualizarLEDsUI();
  const dados = new Uint8Array([estadoAtual]);
  try {
    if ('writeValueWithResponse' in caractLed) {
      await caractLed.writeValueWithResponse(dados);
    } else {
      await caractLed.writeValue(dados);
    }
  } catch (e) {
    console.error('Falha na escrita (WRITE):', e);
  }
}

botaoConectar.addEventListener('click', conectarOuDesconectar);
botaoAllOn.addEventListener('click', () => escreverEstado(0x07));
botaoAllOff.addEventListener('click', () => escreverEstado(0x00));

botoesToggle.forEach(btn => {
  btn.addEventListener('click', () => {
    const bit = parseInt(btn.dataset.bit);
    const novoEstado = estadoAtual ^ (1 << bit);
    escreverEstado(novoEstado);
  });
});

ajustarUIConectado(false);
atualizarLEDsUI();

























// const UUID_SERVICO = '19b10010-e8f2-537e-4f6c-d104768a1214';
// const UUID_CARAC_LED = '19b10011-e8f2-537e-4f6c-d104768a1214';

// let dispositivo = null;
// let servidorGatt = null;
// let caractLed = null;

// const botaoConectar = document.getElementById('btnConnect');
// const rotuloStatus = document.getElementById('status');

// const botaoLed1On = document.getElementById('led1On');
// const botaoLed1Off = document.getElementById('led1Off');
// const botaoLed2On = document.getElementById('led2On');
// const botaoLed2Off = document.getElementById('led2Off');
// const botaoLed3On = document.getElementById('led3On');
// const botaoLed3Off = document.getElementById('led3Off');

// const led1StateLabel = document.getElementById('led1State');
// const led2StateLabel = document.getElementById('led2State');
// const led3StateLabel = document.getElementById('led3State');

// function ajustarUIConectado(conectado, nome = '') {
//   botaoConectar.textContent = conectado ? 'Desconectar' : 'Conectar';
//   [botaoLed1On, botaoLed1Off, botaoLed2On, botaoLed2Off, botaoLed3On, botaoLed3Off].forEach(b => b.disabled = !conectado);
//   rotuloStatus.textContent = conectado ? `Conectado${nome ? ' a ' + nome : ''}` : 'Desconectado';
//   if (!conectado) {
//     led1StateLabel.textContent = '—';
//     led2StateLabel.textContent = '—';
//     led3StateLabel.textContent = '—';
//   }
// }

// function exigirWebBluetooth() {
//   if (!('bluetooth' in navigator)) {
//     alert('Este navegador não suporta Web Bluetooth. Use Chrome/Edge em HTTPS ou localhost.');
//     throw new Error('Web Bluetooth não suportado');
//   }
// }

// async function conectarOuDesconectar() {
//   if (dispositivo?.gatt?.connected) {
//     try { dispositivo.gatt.disconnect(); } catch {}
//     aoDesconectar();
//     return;
//   }
//   exigirWebBluetooth();
//   try {
//     dispositivo = await navigator.bluetooth.requestDevice({
//       filters: [{ namePrefix: 'ESP32_LED_' }],
//       optionalServices: [UUID_SERVICO]
//     });
//     dispositivo.addEventListener('gattserverdisconnected', aoDesconectar);
//     servidorGatt = await dispositivo.gatt.connect();
//     const servico = await servidorGatt.getPrimaryService(UUID_SERVICO);
//     caractLed = await servico.getCharacteristic(UUID_CARAC_LED);
//     ajustarUIConectado(true, dispositivo.name || '');
//   } catch (erro) {
//     console.error('Falha ao conectar:', erro);
//     aoDesconectar();
//   }
// }

// function aoDesconectar() {
//   ajustarUIConectado(false);
//   dispositivo = null;
//   servidorGatt = null;
//   caractLed = null;
// }

// // função que envia [ledIndex, state]
// async function escreverLed(index, ligar) {
//   if (!caractLed) {
//     console.warn('Característica não disponível.');
//     return;
//   }
//   const dados = new Uint8Array([index, ligar ? 1 : 0]);
//   try {
//     // compatibilidade com diferentes navegadores (mantive a lógica do seu código base)
//     if ('writeValueWithResponse' in caractLed) {
//       await caractLed.writeValueWithResponse(dados);
//     } else if ('writeValue' in caractLed) {
//       await caractLed.writeValue(dados);
//     } else if ('writeValueWithoutResponse' in caractLed) {
//       await caractLed.writeValueWithoutResponse(dados);
//     } else {
//       throw new Error('Método de escrita não suportado neste navegador.');
//     }

//     // atualizar label local (não é leitura real do ESP — apenas feedback local)
//     const lbl = index === 1 ? led1StateLabel : index === 2 ? led2StateLabel : led3StateLabel;
//     lbl.textContent = ligar ? 'ON' : 'OFF';
//   } catch (e) {
//     console.error('Falha na escrita (WRITE):', e);
//     alert('Erro ao enviar comando: veja console do navegador.');
//   }
// }

// // listeners dos botões
// botaoConectar.addEventListener('click', conectarOuDesconectar);

// botaoLed1On.addEventListener('click', () => escreverLed(1, true));
// botaoLed1Off.addEventListener('click', () => escreverLed(1, false));
// botaoLed2On.addEventListener('click', () => escreverLed(2, true));
// botaoLed2Off.addEventListener('click', () => escreverLed(2, false));
// botaoLed3On.addEventListener('click', () => escreverLed(3, true));
// botaoLed3Off.addEventListener('click', () => escreverLed(3, false));

// ajustarUIConectado(false);
