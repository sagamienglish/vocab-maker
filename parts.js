export const groups=['名詞','動詞','形容詞・副詞','その他']
export function classify([,english,part,meaning,,override]){
 if(groups.includes(override))return groups.indexOf(override)
 const pos=part.trim().toLowerCase().replace(/[.()（）［］【】]/g,'')
 if(/^(?:代名詞?|代|pron(?:oun)?)(?:$|[ /・、,])/.test(pos)||/代名詞$/.test(pos))return 0
 if(/^none$/i.test(english.trim())&&/^[-ー－—–…\s]*$/.test(pos))return 0
 if(/^(名|noun|n$|n[ /・])/.test(pos))return 0
 if(/^(動|自$|他$|自動|他動|verb|vt|vi|v$|v[ /・])/.test(pos))return 1
 if(/^(形|副|adj|adv|a$)/.test(pos))return 2
 if(!["連語","熟語","phrase","idiom"].includes(pos)&&!/^[-ー－—–…\s]*$/.test(pos))return 3
 const s=english.toLowerCase().replace(/[().…]+/g,' ').trim().replace(/\s+/g,' ')
 if(/^(as a kid|now and then|for example|short for|as follows|at once|in fact|a lot|at first|in the end|of course|in particular|as a result|in general|for instance|all over|right away|in advance|by the way|at least|in time|every day|after all|on time|in other words)\b/.test(s))return 2
 if(/^(as for|regardless of|in spite of|in front of|because of|instead of|according to|in order to|i'm afraid|i am afraid)\b/.test(s))return 3
 if(/^(think|prevent|pay attention|take|go|leave|look|get|devote|be|have|make|keep|do|give|put|bring|turn|come|find|tell|talk|call|run|deal|ask|use|depend|focus|listen|try|play|work|carry|contribute|lead|pick|consider|stand|set|break|help|spend)\b/.test(s))return 1
 if(/^(show business|a number of|the number of|social media|high school|climate change)\b/.test(s))return 0
 if(/(する|を防ぐ|を払う|になる|させる|思いつく|考える|残す|続ける|行う|にする)$/.test(meaning))return 1
 return 3
}
