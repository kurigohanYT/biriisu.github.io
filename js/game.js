
export function createGame() {
    return {
        chairs: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],

        players: [
            { point: 0, out: 0 },
            { point: 0, out: 0 }
        ],

        chooser: 0,
        phase: "choose_loser",

        // 座る人が選んだ椅子（公開情報）
        pendingChair: null,

        // 前回の結果発表用
        lastLoser: null,

        finished: false,
        winner: null,
        lastMessage: ""
    };
}

// ハズレの椅子を選択
export function chooseLoser(game, chair) {
    if (game.finished) return;
    if (game.phase !== "choose_loser") return;
    if (!game.chairs.includes(chair)) return;

    // 前回の結果表示を消す
    game.lastLoser = null;

    game.phase = "choose_chair";

    const sitter = 1 - game.chooser;

    game.lastMessage =
        `${sitter === 0 ? "A" : "B"}が座る椅子を選んでください`;
}

// 座る椅子を選択
export function sit(game, chair, loser) {
    if (game.finished) return;
    if (game.phase !== "choose_chair") return;
    if (!game.chairs.includes(chair)) return;

    const sitter = 1 - game.chooser;
    const player = game.players[sitter];

    if (chair === loser) {
        player.out++;

        game.lastMessage =
            `${sitter === 0 ? "A" : "B"}はアウト！`;
    } else {
        player.point += chair;

        game.lastMessage =
            `${sitter === 0 ? "A" : "B"}は${chair}ポイント獲得！`;
    }

    // 結果発表用に公開
    game.lastLoser = loser;
    game.pendingChair = null;

    if (chair !== loser) {
        game.chairs = game.chairs.filter(c => c !== chair);
    }

    if (player.point > 40) {
        game.finished = true;
        game.winner = sitter;
        game.lastMessage +=
            ` ${sitter === 0 ? "A" : "B"}の勝利！(40pt超え)`;
        return;
    }

    if (player.out >= 3) {
        game.finished = true;
        game.winner = 1 - sitter;
        game.lastMessage +=
            ` ${sitter === 0 ? "A" : "B"}は3アウト！`;
        game.lastMessage +=
            ` ${game.winner === 0 ? "A" : "B"}の勝利！`;
        return;
    }

    if (game.chairs.length === 0) {
        game.finished = true;

        const a = game.players[0].point;
        const b = game.players[1].point;

        if (a > b) {
            game.winner = 0;
            game.lastMessage += " Aの勝利！";
        } else if (b > a) {
            game.winner = 1;
            game.lastMessage += " Bの勝利！";
        } else {
            game.winner = -1;
            game.lastMessage += " 引き分け！";
        }

        return;
    }

    game.chooser = 1 - game.chooser;
    game.phase = "choose_loser";
}