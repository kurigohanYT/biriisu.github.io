
import { login, db } from "./firebase.js";

import {
    ref,
    set,
    get,
    remove,
    onValue
} from "https://www.gstatic.com/firebasejs/12.7.0/firebase-database.js";

import { joinRoom, createRoom } from "./room.js";

import {
    createGame,
    chooseLoser,
    sit
} from "./game.js";

const createRoomButton = document.querySelector("#createRoom");
const roomInfo = document.querySelector("#roomInfo");

const display = document.querySelector(".display");
const buttons = [...display.querySelectorAll("button")];

const status = document.querySelector("#status");
const message = document.querySelector("#message");

const playerA = document.querySelector("#playerA");
const playerB = document.querySelector("#playerB");
const resetButton = document.querySelector("#reset");

const copyRoomButton = document.querySelector("#copyRoom");

const joinRoomInput = document.querySelector("#joinRoomId");
const joinRoomButton = document.querySelector("#joinRoom");
const joinMessage = document.querySelector("#joinMessage");

const myRole = document.querySelector("#myRole");

let game = createGame();

let currentRoomId = null;
let currentPlayerIndex = null;
let currentUser = null;

let stopWatchingRoom = null;

let mySecretLoser = null;

let resolving = false;
let loadingSecret = false;


// 自分の秘密情報を読み込む
async function loadMySecretLoser() {
    if (!currentRoomId) return;
    if (currentPlayerIndex === null) return;
    if (game.phase !== "choose_chair") return;
    if (game.chooser !== currentPlayerIndex) return;
    if (mySecretLoser !== null) return;
    if (loadingSecret) return;

    loadingSecret = true;

    try {
        const secretRef = ref(
            db,
            `roomSecrets/${currentRoomId}/${currentPlayerIndex}`
        );

        const snapshot = await get(secretRef);

        if (snapshot.exists()) {
            mySecretLoser = snapshot.val();
            update();
        }
    } catch (error) {
        console.error("秘密情報の取得失敗:", error);
    } finally {
        loadingSecret = false;
    }
}


// 相手が椅子を選んだ後の判定
async function resolvePendingChair() {
    if (resolving) return;
    if (!currentRoomId) return;
    if (currentPlayerIndex === null) return;
    if (game.finished) return;
    if (game.phase !== "choose_chair") return;
    if (game.chooser !== currentPlayerIndex) return;
    if (game.pendingChair == null) return;

    resolving = true;

    try {
        const secretRef = ref(
            db,
            `roomSecrets/${currentRoomId}/${currentPlayerIndex}`
        );

        const snapshot = await get(secretRef);

        if (!snapshot.exists()) {
            throw new Error("はずれの情報が見つかりません");
        }

        const loser = snapshot.val();
        const chair = game.pendingChair;

        // 結果を判定
        sit(game, chair, loser);

        // 結果を公開
        await set(
            ref(db, `rooms/${currentRoomId}/game`),
            game
        );

        // 秘密情報を削除
        await remove(secretRef);

        mySecretLoser = null;

        update();

        console.log("結果を公開しました！");
    } catch (error) {
        console.error("結果判定失敗:", error);
    } finally {
        resolving = false;
    }
}


// ゲーム状態をリアルタイムで監視
function watchRoom(roomId) {
    if (stopWatchingRoom) {
        stopWatchingRoom();
    }

    const gameRef = ref(db, `rooms/${roomId}/game`);

    stopWatchingRoom = onValue(gameRef, snapshot => {
        if (!snapshot.exists()) return;

        game = snapshot.val();

        // 新しいはずれ選択ターンになったら秘密情報をリセット
        if (game.phase === "choose_loser") {
            mySecretLoser = null;
        }

        console.log("ゲーム状態を受信:", game);

        update();

        // 自分がはずれを選んだ側なら秘密情報を取得
        loadMySecretLoser();

        // 相手が座ったら結果判定
        resolvePendingChair();
    });
}


// 椅子の配置
function updatePosition() {
    const W = display.clientWidth;

    const size = W * 0.12;
    const radius = W * 0.39;

    buttons.forEach((button, i) => {
        const angle = i * Math.PI / 6;

        const x = radius * Math.sin(angle);
        const y = -radius * Math.cos(angle);

        button.style.width = `${size}px`;
        button.style.height = `${size}px`;
        button.style.fontSize = `${size * 0.3}px`;

        button.style.marginLeft = `${x}px`;
        button.style.marginTop = `${y}px`;
    });
}


// 今操作できるプレイヤー
function getActor() {
    if (game.phase === "choose_loser") {
        return game.chooser;
    }

    if (game.phase === "choose_chair") {
        return 1 - game.chooser;
    }

    return null;
}


// 画面更新
function update() {
    // プレイヤー情報
    playerA.textContent =
        `A：${game.players[0].point} pt / ${game.players[0].out} out`;

    playerB.textContent =
        `B：${game.players[1].point} pt / ${game.players[1].out} out`;

    // 自分の役割
    if (currentPlayerIndex !== null) {
        myRole.textContent =
            `あなたは ${currentPlayerIndex === 0 ? "A" : "B"} です`;
    }

    // 状態表示
    if (game.finished) {
        if (game.winner === -1) {
            status.textContent = "引き分け！";
        } else {
            status.textContent =
                `${game.winner === 0 ? "A" : "B"}の勝利！`;
        }
    } else if (game.phase === "choose_loser") {
        status.textContent =
            `${game.chooser === 0 ? "A" : "B"}：はずれの椅子を選んでください`;
    } else {
        status.textContent =
            `${game.chooser === 0 ? "A" : "B"}がはずれを選びました！`;

        status.textContent +=
            ` ${game.chooser === 0 ? "B" : "A"}が座る椅子を選んでください`;
    }

    message.textContent = game.lastMessage;

    // 椅子の表示
    const actor = getActor();

    buttons.forEach(button => {
        const chair = Number(button.textContent);
        const exists = game.chairs.includes(chair);

        button.style.display = exists ? "flex" : "none";

        button.disabled =
            !exists ||
            game.finished ||
            currentPlayerIndex !== actor;

        // はずれ表示
        let showLoser = false;

        if (
            game.phase === "choose_chair" &&
            currentPlayerIndex === game.chooser &&
            mySecretLoser !== null
        ) {
            // はずれを選んだ本人だけに表示
            showLoser = chair === mySecretLoser;
        }

        button.classList.toggle(
            "loser",
            exists && showLoser
        );
    });
}


// 椅子クリック
buttons.forEach(button => {
    button.addEventListener("click", async () => {
        if (!currentRoomId) return;
        if (currentPlayerIndex === null) return;
        if (game.finished) return;

        const actor = getActor();

        if (actor !== currentPlayerIndex) return;

        const chair = Number(button.textContent);

        try {
            if (game.phase === "choose_loser") {
                // 秘密情報を本人専用の場所に保存
                await set(
                    ref(
                        db,
                        `roomSecrets/${currentRoomId}/${currentPlayerIndex}`
                    ),
                    chair
                );

                mySecretLoser = chair;

                chooseLoser(game, chair);

                await set(
                    ref(db, `rooms/${currentRoomId}/game`),
                    game
                );

                update();

            } else if (game.phase === "choose_chair") {
                // 座る椅子だけを公開
                await set(
                    ref(db, `rooms/${currentRoomId}/game/pendingChair`),
                    chair
                );
            }

        } catch (error) {
            console.error("操作失敗:", error);
        }
    });
});


// リセット
resetButton.addEventListener("click", () => {
    console.log("オンラインリセットはまだ未実装です");
});


// ログイン
login()
    .then(user => {
        currentUser = user;

        console.log("ログイン成功！");
        console.log("UID:", user.uid);
    })
    .catch(error => {
        console.error("ログイン失敗:", error);
    });


// ルーム作成
createRoomButton.addEventListener("click", async () => {
    if (!currentUser) return;

    try {
        const roomId = await createRoom(currentUser);

        currentRoomId = roomId;
        currentPlayerIndex = 0;
        mySecretLoser = null;

        myRole.textContent = "あなたは A です";

        roomInfo.textContent = roomId;
        copyRoomButton.disabled = false;

        watchRoom(roomId);

    } catch (error) {
        console.error("ルーム作成失敗:", error);
    }
});


// IDコピー
copyRoomButton.addEventListener("click", async () => {
    try {
        await navigator.clipboard.writeText(roomInfo.textContent);

        copyRoomButton.textContent = "コピーしました！";

        setTimeout(() => {
            copyRoomButton.textContent = "IDをコピー";
        }, 1500);

    } catch (error) {
        console.error("コピー失敗:", error);
        alert("コピーできませんでした");
    }
});


// ルーム参加
joinRoomButton.addEventListener("click", async () => {
    if (!currentUser) return;

    const roomId = joinRoomInput.value.trim();

    try {
        await joinRoom(currentUser, roomId);

        currentRoomId = roomId;
        currentPlayerIndex = 1;
        mySecretLoser = null;

        myRole.textContent = "あなたは B です";

        watchRoom(roomId);

        joinMessage.textContent = "参加成功！";

    } catch (error) {
        console.error("ルーム参加失敗:", error);
        joinMessage.textContent = error.message;
    }
});


// 初期化
update();
updatePosition();

const observer = new ResizeObserver(updatePosition);
observer.observe(display);
