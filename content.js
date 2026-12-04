const levels=['A1','A2','B1','B2','C1','C2'];
// Each unit supplies one shared context for all nine skills.
const units={
 A1:[['Meet a neighbour','My name is Hana. I live near the park. Every morning I walk to school.','Where does Hana live?','Near the park','Near the station','neighbour','جار','A person who lives near you','I live near the park.','I ___ near the park.','live','lives']],
 A2:[
 ['A morning at the market','Last Saturday, I walked to the market. I wanted fresh fruit, but the apples were expensive. I bought some oranges instead.','Why did the speaker buy oranges?','The apples cost too much','The apples were sold out','instead','بدل كده','In place of something else','I bought some oranges instead.','Yesterday I ___ some fruit.','bought','buy'],
 ['Making weekend plans','Maya is meeting her cousin on Sunday. They wanted to go cycling, but rain is likely. They agreed to visit a museum instead.','Why did their plan change?','Rain is likely','The museum is closed','agree','يوافق','To share the same opinion','They agreed to visit a museum.','She is ___ her cousin on Sunday.','meeting','meet'],
 ['Finding your way','I missed the bus, so I asked a woman for directions. She told me to turn left after the bank. The station was across from the library.','What is opposite the station?','The library','The bank','across from','قصاد','On the opposite side of','The station was across from the library.','I asked her ___ directions.','for','at'],
 ['A change at work','My shift starts earlier this month. I used to take the bus, but now I cycle to work. The trip takes twenty minutes.','How does the speaker travel now?','By bicycle','By bus','shift','وردية','A scheduled period of work','My shift starts earlier this month.','The trip ___ twenty minutes.','takes','take']],
 B1:[['Changing a habit','When my bus route changed, I started walking home. At first it seemed inconvenient, yet after a month I noticed that I slept better.','What benefit did the speaker notice?','Better sleep','A shorter journey','inconvenient','مش مريح','Causing extra trouble','At first it seemed inconvenient.','I have walked home ___ March.','since','for']],
 B2:[['Choosing where to work','Flexible work gives employees more control over their day. However, new staff may miss the informal conversations that help them settle in.','What drawback does the speaker identify?','Fewer informal conversations','Longer working hours','drawback','عيب','A disadvantage','New staff may miss informal conversations.','If I had more flexibility, I ___ commute less.','would','will']],
 C1:[['Evidence and uncertainty','Although the trial yielded promising results, its narrow sample limits the conclusions we can draw. A broader study could reveal whether the effect persists.','Why is the conclusion tentative?','The sample was narrow','The trial failed','tentative','مبدئي','Subject to revision as evidence changes','A broader study could reveal whether the effect persists.','Had the sample been larger, the findings ___ have carried more weight.','would','will']],
 C2:[['Reading between the lines','The reviewer calls the proposal impressively ambitious, then devotes three paragraphs to its assumptions. The praise softens what amounts to a fundamental challenge to its feasibility.','What function does the praise serve?','It softens a fundamental objection','It signals unqualified endorsement','feasibility','إمكانية التنفيذ','The practicality of achieving something','The praise softens a fundamental challenge.','The wording implies a reservation, subtle ___ it may be.','though','despite']]
};
const skills=['Listening','Reading','Vocabulary','Grammar','Pronunciation','Shadowing','Writing','Speaking','Conversation'];
const routes=['listening','reading','vocabulary','grammar','pronunciation','shadowing','writing','speaking','conversation'];
const colors=['#b1cde8','#b5d5a3','#efd18c','#cbb9e3','#efb698','#9dd7cb','#efb5c2','#a8c4e8','#c2bbdf'];
const iconPaths=[
 'M4 15v-4a8 8 0 0116 0v4 M4 12h4v8H5q-1 0-1-1z M20 12h-4v8h3q1 0 1-1z',
 'M3 5q5-2 9 1 4-3 9-1v14q-5-2-9 1-4-3-9-1z M12 6v14',
 'M3 6l7-3 9 4-7 3z M3 10l9 4 9-4 M3 15l9 4 9-4',
 'M3 18l5-13 5 13 M5 14h6 M15 10h6 M18 8v10',
 'M4 10v4 M8 6v12 M12 3v18 M16 7v10 M20 10v4',
 'M3 9a8 8 0 0114-3l3 3 M20 4v5h-5 M21 15a8 8 0 01-14 3l-3-3 M4 20v-5h5',
 'M4 20l2-7L17 2l5 5-11 11z M6 13l5 5 M15 4l5 5',
 'M9 5a3 3 0 016 0v7a3 3 0 01-6 0z M5 11a7 7 0 0014 0 M12 18v4 M8 22h8',
 'M3 4h14v10H9l-5 4v-4H3z M18 8h3v12h-3v2l-4-3h-3'];
function icon(i,size=22){return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="'+iconPaths[i]+'"/></svg>'}
