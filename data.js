// 文言（日・英）
window.TAG = '#ぬいぐるみ脱走遊戯'
window.SITE = 'https://tom3games.com/play/plush-escape/'
window.TXT = {
  ja: {
    title: '絶対に取られたくないぬいぐるみ', k: 'クレーンゲームの景品になった', sub: 'アームに掴まれた。はじいて暴れて、抜け出せ',
    start: 'はじめる', how: '遊び方', again: 'もう一回', close: 'もどる', lang: 'EN', muteOn: '音を出す', muteOff: '音を消す',
    guide: 'はじいて暴れろ', guidePC: 'ドラッグしてはじいて暴れろ',
    howT: '遊び方',
    how1: '画面をはじく', how1s: 'ぬいぐるみの上から指をはじく。はじいた向きと場所で、体が動いて回る',
    how2: '爪がゆるむ瞬間を待つ', how2s: 'アームは強い。普段は何をしても抜けない。数秒おきに、左右どちらかの爪が光って開く',
    how3: '開いた方向へ抜ける', how3s: '開いた側へ、揺れに合わせてはじく。景品口に着くまでに脱出すれば勝ち',
    howNote: 'はじいた力は体に残る。同じ向きに続けると大きく動く。むやみに連打しても、ほとんど抜けない',
    howCredit: 'Audio: rubberduck / PWL / StarNinjas / bart / Kenney (CC0)　Physics: cannon-es (MIT)　Three.js (MIT)',
    win: '脱出成功', lose: '取られた', winSay: t => `${t}秒でアームから抜け出した`, loseSay: '景品口へ落ちた。持ち帰られた', edgeSay: '景品口のふちで止まった。取られずに済んだ',
    flicks: 'はじいた回数', time: 'タイム', best: '自己ベスト', newBest: '自己ベスト更新', times: '回', sec: '秒',
    rank: [['あっさり持ち帰り', ''], ['ぬいぐるみ界の脱走王', ''], ['伝説の脱走ぬいぐるみ', '']],
    shareWin: (t, n) => `絶対に取られたくないぬいぐるみで、アームから${t}秒で脱出した！\n${n}回はじいた`,
    shareLose: (n) => `絶対に取られたくないぬいぐるみ。${n}回はじいたのに、景品口に落とされた…`,
    ready: 'アームを点検中',
  },
  en: {
    title: 'The Plush That Won\'t Be Taken', k: 'You are a crane-game prize', sub: 'Caught by the claw. Flick, thrash, break free',
    start: 'Start', how: 'How to play', again: 'Again', close: 'Back', lang: '日本語', muteOn: 'Sound on', muteOff: 'Sound off',
    guide: 'Flick to thrash', guidePC: 'Drag and release to thrash',
    howT: 'How to play',
    how1: 'Flick the screen', how1s: 'Flick from on top of the plush. Where and which way you flick decides how it moves and spins',
    how2: 'Wait for the claws to loosen', how2s: 'The claw is strong. Nothing works most of the time. Every few seconds the claws on one side glow and open',
    how3: 'Slip out toward the gap', how3s: 'Flick toward the side that opens, with the sway. Escape before reaching the prize chute',
    howNote: 'Your flicks stay in the body. Keep pushing the same way and it moves a lot. Mashing at random almost never works',
    howCredit: 'Audio: rubberduck / PWL / StarNinjas / bart / Kenney (CC0)  Physics: cannon-es (MIT)  Three.js (MIT)',
    win: 'Escaped!', lose: 'Taken', winSay: t => `Out of the claw in ${t}s`, loseSay: 'Dropped into the prize chute', edgeSay: 'Stopped on the edge of the chute. Not taken',
    flicks: 'Flicks', time: 'Time', best: 'Best', newBest: 'New best', times: '', sec: 's',
    rank: [['Taken Home', ''], ['Escape Artist Plush', ''], ['Legendary Runaway', '']],
    shareWin: (t, n) => `The Plush That Won't Be Taken: I slipped out of the claw in ${t}s!\n${n} flicks`,
    shareLose: (n) => `The Plush That Won't Be Taken: ${n} flicks and I still got dropped into the chute...`,
    ready: 'Checking the claw',
  },
}
