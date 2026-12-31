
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

        // 電流の椅子の番号
        lastLoser: null,

        // 電流の椅子を公開したか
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

    // 新しい電流の椅子を選択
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

    if (chair === loser) {
        // 電流の椅子を引いた
        player.out++;

        // 得点は0点
        game.revealedLoser = true;

        game.lastMessage =
            `${sitter === 0 ? "A" : "B"}が電流の椅子を引いた！` +
            `仕掛けられた椅子は ${loser} 番！得点は0点！`;
    } else {
        // 安全な椅子に座った
        player.point += chair;

        game.lastMessage =
            `${sitter === 0 ? "A" : "B"}が${chair}番の椅子に座った！` +
            `${chair}点獲得！`;
    }

    // 安全な椅子だけ消える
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
            `${1 - sitter === 0 ? "A" : "B"}の勝利！`;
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
