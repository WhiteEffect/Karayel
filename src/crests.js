// Shared game HUD and offline presentation icons. No DOM dependencies.
const paths={
sun:'M12 7A5 5 0 1 1 11.99 7M12 1V4M12 20V23M1 12H4M20 12H23M4 4L6 6M18 18L20 20M4 20L6 18M18 6L20 4',
crystal:'M12 2 21 8 17 19 12 22 7 19 3 8ZM3 8H21M9 8 12 2 15 8 12 22Z',
screen:'M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15',
blood:'M12 2C10 7 5 10 5 15A7 7 0 1 0 19 15C19 10 14 7 12 2ZM9 15Q9 17 11 18',
torch:'M12 2C19 8 21 12 18 17Q16 21 12 22C4 21 2 14 7 9L9 13Q13 9 12 2Z',

home:'M3 10 12 3 21 10V21H15V14H9V21H3Z',
user:'M4 21V18Q4 14 12 14T20 18V21ZM12 3a4 4 0 1 0 .01 0',
users:'M2 21V18Q2 14 9 14T16 18V21ZM9 3a4 4 0 1 0 .01 0M16 4Q22 7 16 11M18 14Q23 15 22 21',
swords:'M3 3 8 4 19 15 15 19 4 8ZM13 21 21 13M17 17 22 22M14 7 16 4 21 3 20 8 17 11M7 13 5 15 9 19 11 17M3 13 11 21M7 17 2 22',
book:'M12 6Q7 3 2 4V19Q7 18 12 21 17 18 22 19V4Q17 3 12 6V21',
cog:'M10 2H14L15 5 18 6 21 6 23 10 20 12 21 15 22 17 19 21 16 19 14 22H10L8 19 5 21 2 17 4 14 4 11 1 9 4 5 7 6 9 5ZM12 8a4 4 0 1 0 .01 0',
pen:'M4 16 16 4Q18 2 20 4T20 8L8 20 3 21ZM14 6 18 10',
arrow:'M4 5 11 12 4 19M12 5 19 12 12 19',down:'M5 9 12 16 19 9',
pin:'M12 22Q-3 8 8 3Q12 1 16 3Q27 8 12 22ZM12 7a3 3 0 1 0 .01 0',
sound:'M3 9H7L13 4V20L7 15H3ZM16 8Q20 12 16 16M19 5Q26 12 19 19',
mute:'M3 9H7L13 4V20L7 15H3ZM17 9 23 15M17 15 23 9'}
export function icon(n){
 return '<svg viewBox="0 0 24 24">'+(n==='gold'?'<path fill="#ffad15" stroke="#ffe18c" stroke-width="2" d="m12 2 9 5v10l-9 5-9-5V7Z"/><path fill="#ae5e05" d="M12 6 17 12 12 18 7 12Z"/>':n==='claw'?'<path fill="currentColor" d="M1 22 10 3 14 1 7 18ZM8 23 17 4 20 2 14 19ZM15 24 22 7 24 6 20 19Z"/>':'<path fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="2" d="'+paths[n]+'"/>')+'</svg>'
}
