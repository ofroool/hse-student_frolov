// =====================================================================
// Скрипт сайта «Я — студент ВШЭ»
// Все функции и обработчики событий лежат здесь.
// Привязка обработчиков и работа с DOM — только внутри window.onload.
// =====================================================================

// ---------- Общие функции ----------

// Случайное целое число от 0 до max - 1
function getRandomInt(max) {
  return Math.floor(Math.random() * max);
}

// Случайный элемент массива
function randomItem(arr) {
  return arr[getRandomInt(arr.length)];
}

// Текущее время в виде ЧЧ:ММ
function timeNow() {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return hh + ":" + mm;
}

// ---------- График y = sin x на canvas ----------

function drawSinGraph() {
  const canvas = document.getElementById("sin-canvas");
  if (!canvas) {
    return;
  }
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;

  // Оси
  ctx.strokeStyle = "#999";
  ctx.beginPath();
  ctx.moveTo(0, h / 2);
  ctx.lineTo(w, h / 2);
  ctx.moveTo(1, 0);
  ctx.lineTo(1, h);
  ctx.stroke();

  // Кривая
  ctx.strokeStyle = "#1f3f8f";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let px = 0; px <= w; px++) {
    const x = px / w * 2 * Math.PI;
    const py = h / 2 - Math.sin(x) * (h / 2 - 10);
    if (px === 0) {
      ctx.moveTo(px, py);
    } else {
      ctx.lineTo(px, py);
    }
  }
  ctx.stroke();
}

// ---------- Карта (OpenLayers) ----------

// Точки на карте: [долгота, широта]
const places = [
  {
    name: "МИЭМ НИУ ВШЭ, Таллинская ул., 34",
    text: "Московский институт электроники и математики, Строгино.",
    coords: [37.4098, 55.8034]
  }
];

function initMap() {
  const mapElement = document.getElementById("map");
  if (!mapElement) {
    return;
  }
  if (typeof ol === "undefined") {
    mapElement.textContent = "Не удалось загрузить библиотеку карты. Проверьте подключение к интернету.";
    return;
  }

  // Маркеры
  const features = places.map(function (place) {
    const feature = new ol.Feature({
      geometry: new ol.geom.Point(ol.proj.fromLonLat(place.coords))
    });
    feature.set("name", place.name);
    feature.set("text", place.text);
    return feature;
  });

  const markerStyle = new ol.style.Style({
    image: new ol.style.Circle({
      radius: 9,
      fill: new ol.style.Fill({ color: "#e0452b" }),
      stroke: new ol.style.Stroke({ color: "#ffffff", width: 3 })
    })
  });

  const markers = new ol.layer.Vector({
    source: new ol.source.Vector({ features: features }),
    style: markerStyle
  });

  // Всплывающая подсказка над маркером
  const popupElement = document.getElementById("map-popup");
  const popup = new ol.Overlay({
    element: popupElement,
    positioning: "bottom-center",
    offset: [0, -14],
    stopEvent: false
  });

  const map = new ol.Map({
    target: "map",
    layers: [
      new ol.layer.Tile({ source: new ol.source.OSM() }),
      markers
    ],
    overlays: [popup],
    view: new ol.View({
      center: ol.proj.fromLonLat(places[0].coords),
      zoom: 15
    })
  });

  // Клик по маркеру — показать подсказку
  map.on("click", function (event) {
    const feature = map.forEachFeatureAtPixel(event.pixel, function (f) {
      return f;
    });
    if (feature) {
      popupElement.innerHTML = "<b>" + feature.get("name") + "</b><br>" + feature.get("text");
      popupElement.style.display = "block";
      popup.setPosition(feature.getGeometry().getCoordinates());
    } else {
      popupElement.style.display = "none";
    }
  });

  // Курсор-рука над маркером
  map.on("pointermove", function (event) {
    const hit = map.hasFeatureAtPixel(event.pixel);
    map.getTargetElement().style.cursor = hit ? "pointer" : "";
  });
}

// ---------- Чат с автором ----------

// Ключевые слова и варианты ответов (ответ выбирается случайно)
const chatRules = [
  {
    words: ["привет", "здравствуй", "добрый", "хай", "hello"],
    answers: ["Привет! Рад, что заглянули 🙂", "Здравствуйте! Чем могу помочь?", "Хай! Как дела?"]
  },
  {
    words: ["как дела", "как ты", "как жизнь"],
    answers: ["Отлично, доделываю домашку по вебу!", "Нормально, только дедлайны поджимают.", "Хорошо! Пью кофе и учу JavaScript."]
  },
  {
    words: ["учёб", "учеб", "пар", "сесси", "экзамен"],
    answers: ["Учёба идёт полным ходом, сессия не за горами.", "Сегодня было три пары, голова кипит.", "Экзамены сдам, главное — не откладывать."]
  },
  {
    words: ["вшэ", "вышк", "универ"],
    answers: ["ВШЭ — лучший университет, проверено лично!", "В Вышке много проектов и сильные преподаватели.", "Корпус МИЭМ в Строгино можно найти на карте выше."]
  },
  {
    words: ["дз", "домашк", "задани", "дедлайн"],
    answers: ["Домашка почти готова, осталось выложить на GitHub Pages.", "Дедлайн — лучший мотиватор!", "Задания интересные, особенно с картой и чатом."]
  },
  {
    words: ["javascript", "js", "html", "css", "код"],
    answers: ["Обожаю писать код!", "HTML — скелет, CSS — одежда, JavaScript — мозги страницы.", "Сейчас как раз разбираюсь с обработчиками событий."]
  },
  {
    words: ["пока", "до свидания", "спасибо"],
    answers: ["Пока! Заходите ещё 👋", "Спасибо, что написали!", "До встречи!"]
  }
];

// Ответы, если ключевых слов нет
const defaultAnswers = [
  "Интересно! Расскажите подробнее.",
  "Хм, надо подумать...",
  "Не совсем понял, но звучит здорово!",
  "Спросите меня про учёбу, ВШЭ или домашку 🙂"
];

// Ответы на голосовые сообщения
const voiceAnswers = [
  "Послушал голосовое — отличный голос! 🎧",
  "Спасибо за голосовое, отвечу текстом: всё понял!",
  "Голосовые — это удобно. Записал себе в заметки."
];

// Подобрать ответ по ключевым словам
function getBotAnswer(text) {
  const lower = text.toLowerCase();
  for (let i = 0; i < chatRules.length; i++) {
    const rule = chatRules[i];
    for (let j = 0; j < rule.words.length; j++) {
      if (lower.indexOf(rule.words[j]) !== -1) {
        return randomItem(rule.answers);
      }
    }
  }
  return randomItem(defaultAnswers);
}

// Добавить сообщение в окно чата.
// who: "me" — пользователь, "bot" — автор страницы.
// content: строка текста или DOM-элемент (например, аудиоплеер).
function addMessage(who, content) {
  const list = document.getElementById("chat-messages");
  const message = document.createElement("div");
  message.classList.add("message", who === "me" ? "message-me" : "message-bot");

  if (typeof content === "string") {
    const p = document.createElement("p");
    p.textContent = content;
    message.appendChild(p);
  } else {
    message.appendChild(content);
  }

  const time = document.createElement("time");
  time.textContent = timeNow();
  message.appendChild(time);

  list.appendChild(message);
  list.scrollTop = list.scrollHeight;
  return message;
}

// Автор «печатает», затем отвечает через случайную паузу
function botReply(answer) {
  const typing = addMessage("bot", "печатает…");
  typing.classList.add("typing");
  setTimeout(function () {
    typing.remove();
    addMessage("bot", answer);
  }, 700 + getRandomInt(1200));
}

// Отправка текстового сообщения
function sendTextMessage(event) {
  event.preventDefault();
  const input = document.getElementById("chat-input");
  const text = input.value.trim();
  if (text === "") {
    return;
  }
  addMessage("me", text);
  input.value = "";
  botReply(getBotAnswer(text));
}

// Открыть / закрыть окно чата
function toggleChat() {
  const chat = document.getElementById("chat");
  chat.classList.toggle("chat-open");
  if (chat.classList.contains("chat-open")) {
    document.getElementById("chat-input").focus();
  }
}

// ---------- Голосовые сообщения ----------

let mediaRecorder = null;
let audioChunks = [];

// Начать или остановить запись с микрофона
function toggleRecording() {
  const button = document.getElementById("chat-mic");

  // Запись идёт — останавливаем
  if (mediaRecorder && mediaRecorder.state === "recording") {
    mediaRecorder.stop();
    return;
  }

  if (!navigator.mediaDevices || !window.MediaRecorder) {
    addMessage("bot", "Ваш браузер не поддерживает запись звука 😔");
    return;
  }

  navigator.mediaDevices.getUserMedia({ audio: true })
    .then(function (stream) {
      audioChunks = [];
      mediaRecorder = new MediaRecorder(stream);

      mediaRecorder.addEventListener("dataavailable", function (e) {
        if (e.data.size > 0) {
          audioChunks.push(e.data);
        }
      });

      mediaRecorder.addEventListener("stop", function () {
        // Отключаем микрофон
        stream.getTracks().forEach(function (track) {
          track.stop();
        });
        button.classList.remove("recording");
        button.title = "Записать голосовое";

        // Голосовое остаётся только в браузере: на сервер ничего не уходит
        const blob = new Blob(audioChunks, { type: mediaRecorder.mimeType });
        const audio = document.createElement("audio");
        audio.controls = true;
        audio.src = URL.createObjectURL(blob);
        addMessage("me", audio);
        botReply(randomItem(voiceAnswers));
      });

      mediaRecorder.start();
      button.classList.add("recording");
      button.title = "Остановить запись";
    })
    .catch(function () {
      addMessage("bot", "Нет доступа к микрофону. Разрешите его в настройках браузера.");
    });
}

// ---------- Форма обратной связи ----------

function updateAgeOutput() {
  document.getElementById("age-out").value = document.getElementById("age").value;
}

// =====================================================================
// Точка входа: всё подключаем после загрузки страницы
// =====================================================================
window.onload = function () {
  // График и карта — только на главной странице
  drawSinGraph();
  initMap();

  // Чат
  const chatToggle = document.getElementById("chat-toggle");
  if (chatToggle) {
    chatToggle.addEventListener("click", toggleChat);
    document.getElementById("chat-close").addEventListener("click", toggleChat);
    document.getElementById("chat-form").addEventListener("submit", sendTextMessage);
    document.getElementById("chat-mic").addEventListener("click", toggleRecording);
    addMessage("bot", "Привет! Я Дмитрий, автор этой страницы. Спросите меня про учёбу, ВШЭ или домашку. Можно записать голосовое 🎤");
  }

  // Ползунок возраста на странице обратной связи
  const age = document.getElementById("age");
  if (age) {
    age.addEventListener("input", updateAgeOutput);
  }
};
