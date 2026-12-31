
export function createGame() {
    return {
        chairs: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
        players: [
            { point: 0, out: 0 },
            { point: 0, out: 0 }
        ],
        chooser: 0,
        phase: "choose_loser",
        pendingChair: null,
        lastLoser: null,
        revealedLoser: false,
        finished: false,
        winner: null,
        lastMessage: ""
    };
}

export function chooseLoser(game, chair) {
    if (game.finished) return;
    if (game.phase !== "choose_loser") return;
    if (!game.chairs.includes(chair)) return;

    game.lastLoser = chair;
    game.revealedLoser = false;
    game.pendingChair = null;
    game.phase = "choose_chair";

    const sitter = 1 - game.chooser;

    game.lastMessage =
        `${sitter === 0 ? "A" : "B"}が座る椅子を選んでください`;
}

export function sit(game, chair, loser) {
    if (game.finished) return;
    if (game.phase !== "choose_chair") return;
    if (!game.chairs.includes(chair)) return;
    if (!game.chairs.includes(loser)) return;

    const sitter = 1 - game.chooser;
    const player = game.players[sitter];

    // 電流の椅子を引いた
    if (chair === loser) {
        player.out++;

        // 得点を0にする
        player.point = 0;

        // 電流の椅子を公開
        game.lastLoser = loser;
        game.revealedLoser = true;

        game.lastMessage =
            `${sitter === 0 ? "A" : "B"}が電流の椅子を引いた！` +
            `電流の椅子は ${loser} 番！得点は0点！`;
    } else {
        // 安全な椅子
        player.point += chair;

        game.lastMessage =
            `${sitter === 0 ? "A" : "B"}が${chair}番に座った！` +
            `${chair}点獲得！`;
    }

    // 電流の椅子は消さない
    // 安全な椅子だけ消す
    if (chair !== loser) {
        game.chairs = game.chairs.filter(c => c !== chair);
    }

    // 40点を超えたら勝ち
    if (player.point > 40) {
        game.finished = true;
        game.winner = sitter;
        game.lastMessage =
            `${sitter === 0 ? "A" : "B"}の勝利！40点を超えた！`;
        return;
    }

    // 3アウトで負け
    if (player.out >= 3) {
        game.finished = true;
        game.winner = 1 - sitter;
        game.lastMessage =
            `${sitter === 0 ? "A" : "B"}が3アウト！` +
            `${sitter === 0 ? "B" : "A"}の勝利！`;
        return;
    }

    // 全椅子がなくなったら得点判定
    if (game.chairs.length === 0) {
        game.finished = true;

        if (game.players[0].point > game.players[1].point) {
            game.winner = 0;
            game.lastMessage = "Aの勝利！";
        } else if (game.players[1].point > game.players[0].point) {
            game.winner = 1;
            game.lastMessage = "Bの勝利！";
        } else {
            game.winner = -1;
            game.lastMessage = "引き分け！";
        }

        return;
    }

    // 次のターン
    game.chooser = 1 - game.chooser;
    game.phase = "choose_loser";
    game.pendingChair = null;
}
