import {
    ref,
    set,
    runTransaction
} from "https://www.gstatic.com/firebasejs/12.7.0/firebase-database.js";

import { db } from "./firebase.js";
import { createGame } from "./game.js";

export async function createRoom(user) {
    const roomId = Math.floor(
        100000 + Math.random() * 900000
    ).toString();

    await set(ref(db, "rooms/" + roomId), {
        host: user.uid,
        guest: null,
        status: "waiting",
        createdAt: Date.now(),
        game: createGame()
    });

    return roomId;
}

export async function joinRoom(user, roomId) {
    if (!/^\d{6}$/.test(roomId)) {
        throw new Error("ルームIDは6桁の数字で入力してください");
    }

    const roomRef = ref(db, "rooms/" + roomId);

    const result = await runTransaction(roomRef, currentData => {
        if (currentData === null) {
            return null;
        }

        if (currentData.host === user.uid) return;
        if (currentData.guest != null) return;
        if (currentData.status !== "waiting") return;

        currentData.guest = user.uid;
        return currentData;
    });

    if (!result.committed) {
        throw new Error("参加できません。IDやルームの状態を確認してください");
    }

    return roomId;
}