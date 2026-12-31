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
        // 重要：nullを返してサーバーのデータとの再確認を促す
        if (currentData === null) return null;

        if (currentData.host === user.uid) return;
        if (currentData.guest != null) return;
        if (currentData.status !== "waiting") return;

        currentData.guest = user.uid;
        return currentData;
    });

    if (!result.committed) {
        const data = result.snapshot.val();

        if (!data) {
            throw new Error("ルームが存在しません");
        }
        if (data.host === user.uid) {
            throw new Error("自分が作成したルームには参加できません");
        }
        if (data.guest != null) {
            throw new Error("すでにプレイヤーBが参加しています");
        }
        if (data.status !== "waiting") {
            throw new Error("このルームは参加受付中ではありません");
        }

        throw new Error("参加処理がキャンセルされました");
    }

    return roomId;
}
