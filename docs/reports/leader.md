# Report cards: Great Leader

Mark anything that is not funny, too strong, or too weak. "(if ignored)" is what happens when the report expires.

## Cards drawn at this desk

1. **Ministry of Statues** · 6 weeks · `leader.statue`
   Request for 2,000 to build a statue of you. The current statue is of the previous Great Leader.
   - **APPROVED**: The people look up. Literally · your defence +1 · state budget -400
   - **MELT THE OLD ONE**: The old Leader remembers · +100 to your ledger · a trace
   - **REJECTED**: Modest. Suspiciously modest · the real mood +2 *(if ignored)*

2. **Captain of the Palace Guard** · 4 weeks · `leader.hats`
   The palace guard requests new hats. Taller ones. For morale.
   - **TALLER HATS**: The guard stands taller · your defence +1 · state budget -200
   - **SAME HATS**: army loyalty -2 *(if ignored)*

3. **Protocol Office** · 5 weeks · `leader.birthday`
   Your birthday is in six weeks. Every ministry is expected to prepare a present.
   - **ASK THE PRESS**: goes to the Propaganda
    - *sent to the Propaganda:* **Office of the Great Leader** · 5 weeks · `propaganda.present`
       [sender] would like a birthday present. "Not another portrait."
       - **ANOTHER PORTRAIT**: suspicion +3 *(if ignored)*
       - **A NATIONAL HOLIDAY**: The nation sleeps in · suspicion -2 · the real mood +3
       - **A GOLD PORTRAIT**: Some gold goes missing · +60 to your ledger · a trace · +60 for the sender · a trace

   - **NO PRESENTS**: The cabinet is relieved *(if ignored)*

4. **Protocol Office** · 4 weeks · `leader.title`
   Your official title is now 47 words long. Radio announcers faint before they reach the end.
   - **SHORTEN IT**: The announcers breathe again · the real mood +2
   - **ADD A WORD**: "...and Unconquerable" · your defence +1 · the real mood -2
   - **STRONGER LUNGS**: Announcers train like athletes · state budget -100 *(if ignored)*

5. **Palace Kitchen** · 4 weeks · `leader.taster`
   Your food taster has gained twenty kilos. He says the job is going very well.
   - **HIRE A SECOND**: Two tasters, twice as safe · your defence +1 · state budget -100
   - **A DIET**: He is very sad *(if ignored)*
   - **TASTE IT YOURSELF**: Brave. Delicious · the real mood +1

6. **Palace Astrologer** · 4 weeks · `leader.astrologer`
   The palace astrologer offers to tell you which minister will betray you. She charges per minister.
   - **ASK ABOUT ARMY**: The stars frown at the Army · -50 from your ledger · suspicion of Army +5
   - **ASK ABOUT POLICE**: The stars frown at the Police · -50 from your ledger · suspicion of Secret Police +5
   - **SEND HER AWAY**: She saw that coming *(if ignored)*

7. **Palace Security** · 5 weeks · `leader.double`
   People say you use a body double. You have never had one. Should you?
   - **HIRE ONE**: He waves better than you · your defence +1 · state budget -200
   - **DENY IT**: Nobody believes it · the real mood -1 *(if ignored)*
   - **BE SEEN**: Seen in three cities at once · the real mood +2

8. **Palace Steward** · 5 weeks · `leader.rooms`
   The palace has 400 rooms. You have been in nine of them.
   - **OPEN THEM**: Citizens visit, amazed · the real mood +4
   - **100 MORE ROOMS**: More places to hide · your defence +1 · state budget -400
   - **EXPLORE**: Room 212 is full of police microphones · suspicion of Secret Police +5 *(if ignored)*

9. **Medal Committee** · 4 weeks · `leader.medal`
   The Medal Committee proposes a medal for you, for winning the most medals.
   - **ACCEPT**: Your chest grows heavier · the real mood -1 *(if ignored)*
   - **ACCEPT TWICE**: A medal for the medal · your defence +1 · the real mood -2
   - **DECLINE**: Modesty! The nation is charmed · the real mood +2

10. **Editor of The Daily Truth** · 3 weeks · `leader.photo`
   In today's cabinet photograph, [Army minister] is in the middle. You are at the edge.
   - **CROP THE ARMY**: The Army minister notices · suspicion of Army +6
   - **REPRINT IT**: You are in the middle now, and larger · state budget -100
   - **LET IT GO**: Nothing happens *(if ignored)*

11. **Palace Tailor** · 4 weeks · `leader.suit`
   The palace tailor offers a bulletproof suit. It weighs sixty kilos and comes in gold.
   - **BUY IT**: You walk slowly, safely · -120 from your ledger · your defence +1
   - **FOR THE STATUE**: The statue looks magnificent · state budget -200 · the real mood +1
   - **NO**: Nothing happens *(if ignored)*

12. **Palace Architect** · 5 weeks · `leader.newpalace`
   The architect has drawn you a new palace. It is very beautiful and costs 5,000.
   - **ORDER THE TREASURY**: goes to the Treasury
    - *sent to the Treasury:* **Office of the Great Leader** · 4 weeks · `treasury.palace`
       [sender] would like a new palace, and asks you to find 5,000 for it.
       - **FIND IT**: The Leader is very pleased · suspicion -3 · state budget -400
       - **FIND A BIT MORE**: The extra is shared, quietly · +120 to your ledger · a trace · +120 for the sender · a trace
       - **THERE IS NONE**: The Leader does not like that answer · suspicion +6 *(if ignored)*

   - **A PALACE TAX**: Every citizen owns one brick · state budget +400 · the real mood -5
   - **LIVE MODESTLY**: Only 400 rooms. The nation is moved · the real mood +2 *(if ignored)*

13. **General Staff** · 4 weeks · `leader.armyloyal`
   You ask whether the Army is loyal. The Army says it is very loyal, and asks for a pay rise.
   - **GIVE THE RAISE**: Very loyal indeed · state budget -300 · army loyalty +4
   - **ORDER A PARADE**: goes to the Army
    - *sent to the Army:* **Office of the Great Leader** · 4 weeks · `army.loyaltyparade`
       [sender] orders a parade to prove the Army's loyalty. Next Tuesday. Every tank.
       - **EVERY TANK**: The Leader is convinced · suspicion -3 · parade readiness +10
       - **MOST TANKS**: Some tanks are busy · parade readiness +5
       - **NOT TUESDAY**: The Leader wonders why · suspicion +5 *(if ignored)*

   - **SAY NOTHING**: The generals wonder · army loyalty -2 *(if ignored)*

14. **Your own curiosity** · 4 weeks · `leader.whatpeoplethink`
   You would like to know what the people really think. Only the Secret Police knows.
   - **ASK THE POLICE**: goes to the Secret Police
    - *sent to the Secret Police:* **Office of the Great Leader** · 4 weeks · `police.think`
       [sender] asks what the people really think. All of it.
       - **THE TRUTH**: The Leader goes very quiet · suspicion +3
       - **AN EDITED TRUTH**: The nice parts · suspicion -2
       - **WHAT THEY LIKE**: The people are delighted, officially · suspicion -3 · the real mood -2 *(if ignored)*

   - **ASK A CITIZEN**: He is very nervous and very kind · the real mood +2
   - **DON'T ASK**: Nothing happens *(if ignored)*

15. **Institute of History** · 5 weeks · `leader.biography`
   Your official biography is ready. It begins: "At birth, the baby saluted."
   - **PRINT IT**: Compulsory bedtime reading · the real mood -1 *(if ignored)*
   - **ADD MORE**: Aged two, you defeated an army · your defence +1 · the real mood -2
   - **CUT THE BIRTH**: Almost believable · the real mood +1

16. **Ministry of Weather** · 3 weeks · `leader.rain`
   Rain is forecast for your speech. The Ministry of Weather asks what weather you would like.
   - **SUN**: Clouds are pushed away by giant fans · state budget -100 · the real mood -1
   - **RAIN, PROUDLY**: You speak in the rain. People are moved · the real mood +2
   - **MOVE THE SPEECH**: Indoors, dry, dull *(if ignored)*

17. **Secret Police** · 4 weeks · `leader.oldportrait`
   A shopkeeper still has a portrait of the previous Leader on his wall. He says he forgot to take it down eight years ago.
   - **FORGIVE HIM**: The street loves you for it · the real mood +2
   - **SEND HIM YOURS**: Free of charge, compulsory *(if ignored)*
   - **ARREST HIM**: The guard is pleased, the street is not · your defence +1 · the real mood -3

18. **Secret Police** · 4 weeks · `leader.newcar`
   [Treasury minister] has a new car, a new dacha and a new watch. The salary has not changed.
   - **ORDER AN AUDIT**: The Treasury sweats · suspicion of Treasury +8
   - **ASK FOR A CAR**: A matching car, for you · +120 to your ledger · a trace
   - **IGNORE IT**: Nothing happens *(if ignored)*

19. **Ministry of Propaganda** · 4 weeks · `leader.dayofyou`
   Propaganda proposes a National Day of You. The nation already has eleven.
   - **APPROVE**: Twelve · the real mood -2 *(if ignored)*
   - **A WEEK OF ME**: Seven more days · your defence +1 · the real mood -4
   - **DECLINE**: Eleven is plenty · the real mood +2

20. **Palace Psychologist** · 4 weeks · `leader.dream`
   You dreamt that one of your ministers was wearing your hat. The psychologist asks which one.
   - **THE ARMY**: Dreams can be evidence · suspicion of Army +5
   - **THE PRESS**: Dreams can be evidence · suspicion of Propaganda +5
   - **NOBODY**: It was your own hat, on you *(if ignored)*

21. **Captain of the Palace Guard** · 4 weeks · `leader.guardpay`
   The palace guard has not been paid for three months. They are still guarding. Mostly.
   - **PAY THEM**: Guarding resumes fully · your defence +1 · state budget -300
   - **PAY THEM MYSELF**: From your own pocket. They remember · -100 from your ledger · your defence +1
   - **MEDALS INSTEAD**: Shiny, unpaid · army loyalty -2 *(if ignored)*

22. **Protocol Office** · 4 weeks · `leader.visit`
   A foreign leader invites you on a state visit. You have not left the palace in four years.
   - **GO**: Photographs abroad! The nation is proud · the real mood +2 · state budget -100
   - **SEND A DOUBLE**: He has a lovely time · state budget -100
   - **REFUSE**: The palace is safer · the real mood -1 *(if ignored)*

23. **Honours Committee** · 4 weeks · `leader.honours`
   The honours list needs your signature. It includes three ministers, a horse, and a man nobody knows.
   - **SIGN IT**: The horse is delighted *(if ignored)*
   - **CUT THE STRANGER**: He was a spy, of course · your defence +1
   - **ONLY THE HORSE**: The ministers sulk, the nation laughs · the real mood +2

24. **Palace Security** · 4 weeks · `leader.chair`
   Your chair faces the door. Your advisers suggest a chair that faces every door.
   - **A SPINNING THRONE**: Dizzying, but safe · -60 from your ledger · your defence +1
   - **NO MORE DOORS**: Visitors climb in by ladder · your defence +1 · state budget -300
   - **KEEP THE CHAIR**: Nothing happens *(if ignored)*

25. **Ministry of Agriculture** · 4 weeks · `leader.harvest`
   The harvest report says "record". The bread queue says otherwise. Which one do you believe?
   - **THE REPORT**: The queue grows · the real mood -2 *(if ignored)*
   - **THE QUEUE**: Bread is bought abroad · state budget -200 · the real mood +3
   - **ASK THE TREASURY**: goes to the Treasury
    - *sent to the Treasury:* **Office of the Great Leader** · 4 weeks · `treasury.harvest`
       [sender] asks whether the record harvest really exists. The bread queue has doubts.
       - **IT EXISTS**: Somewhere · suspicion -2 · the real mood -2 *(if ignored)*
       - **IMPORT SOME**: Now it exists · state budget -300 · inflation -1
       - **THE ARMY ATE IT**: Suspicion falls on the Army · suspicion of Army +4


26. **Palace Chef** · 4 weeks · `leader.cake`
   The palace chef proposes a thirty-metre birthday cake in your shape.
   - **EAT THE HEAD**: Symbolic, delicious · the real mood +2
   - **LIFE SIZE**: A sensible cake *(if ignored)*
   - **FEED THE CAPITAL**: Everyone gets a piece of you · state budget -200 · the real mood +4

27. **Central Post Office** · 4 weeks · `leader.fanmail`
   Your fan mail has fallen by 40%. The post office asks whether you would like more.
   - **YES**: Love letters become compulsory · the real mood -2
   - **READ THE REST**: Mostly complaints about bread
   - **STOP COUNTING**: Ignorance is bliss *(if ignored)*

28. **A courtier** · 3 weeks · `leader.retire`
   A courtier asks, very quietly, whether you have ever thought about retirement.
   - **DISMISS HIM**: The palace learns the lesson · your defence +1
   - **WHO SENT HIM?**: He points at the Police · suspicion of Secret Police +5
   - **LAUGH**: He laughs too, nervously *(if ignored)*

29. **Secret Police** · 4 weeks · `leader.humming`
   A minister was heard humming the previous Leader's anthem. The minister was [Propaganda minister].
   - **PUNISH**: Propaganda is in trouble · suspicion of Propaganda +7
   - **FORGIVE**: Propaganda owes you one · Propaganda owes you a favour
   - **HUM YOURS LOUDER**: The palace hums with you · the real mood -1 *(if ignored)*

30. **Director of the National Zoo** · 4 weeks · `leader.lion`
   The National Zoo asks to name its new lion after you. The lion is a little lazy.
   - **ALLOW IT**: Children love the lazy lion · the real mood +2 *(if ignored)*
   - **A BRAVER LION**: Imported, ferocious, expensive · state budget -200
   - **NAME IT ARMY**: The Army minister is not amused · suspicion of Army +3

31. **Military Engineers** · 5 weeks · `leader.tunnel`
   Your secret escape tunnel is finished. It comes out in the Army's barracks.
   - **MOVE THE EXIT**: Now it comes out in a bakery · your defence +1 · state budget -300
   - **FILL IT IN**: Nothing happens
   - **KEEP IT**: You hear what the barracks say · a file on Army *(if ignored)*

32. **Office of Revenue** · 4 weeks · `leader.yourtax`
   The tax office asks, politely, whether you would like to pay tax this year.
   - **NO**: As usual *(if ignored)*
   - **A LITTLE**: Historic! · state budget +100 · the real mood +2
   - **A LOT, PUBLICLY**: The nation is stunned · -100 from your ledger · the real mood +4

33. **State Portrait Studio** · 4 weeks · `leader.portraits`
   There are 2 million portraits of you in the nation, and 1.8 million homes.
   - **ONE PER HOME**: 200,000 spare · the real mood +1 *(if ignored)*
   - **TWO PER HOME**: One for each wall · state budget -200 · the real mood -2
   - **SELL THE SPARES**: Collectors pay well · +100 to your ledger · a trace

34. **Anonymous** · 4 weeks · `leader.party`
   An anonymous letter says one of your ministers is planning "a birthday party". It is not your birthday.
   - **ASK THE POLICE**: goes to the Secret Police
    - *sent to the Secret Police:* **Office of the Great Leader** · 4 weeks · `police.party`
       [sender] orders you to find the minister who is planning "a birthday party". It is not the Leader's birthday.
       - **NAME THE ARMY**: The Army is watched closely · suspicion of Army +8
       - **NAME THE PRESS**: Propaganda is watched closely · suspicion of Propaganda +8
       - **FIND NOTHING**: The Leader expected more · suspicion +3 *(if ignored)*

   - **DOUBLE THE GUARD**: Twice the hats · your defence +1 · state budget -200
   - **IGNORE IT**: Probably a real birthday *(if ignored)*

35. **Palace Secretary** · 4 weeks · `leader.speechwriter`
   Your speechwriter has written the same speech for nine years. Nobody has noticed.
   - **GIVE HIM A RAISE**: Ten more years of the same · -50 from your ledger
   - **A NEW SPEECH**: People actually listen · the real mood +2
   - **SAY NOTHING**: Nothing happens *(if ignored)*

36. **Palace Gossip** · 4 weeks · `leader.dinner`
   Your ministers held a dinner. You were not invited. They say it was "very boring".
   - **A BIGGER DINNER**: Attendance compulsory · your defence +1 · state budget -200
   - **ASK WHO CAME**: The Treasury booked the table · suspicion of Treasury +5
   - **BELIEVE THEM**: Nothing happens *(if ignored)*

37. **Palace Hatter** · 4 weeks · `leader.tallhat`
   Your hat has grown taller every year. It now needs its own guard.
   - **A HAT GUARD**: Guards for the hat, and for you · your defence +1 · state budget -100
   - **A SMALLER HAT**: You look almost normal · the real mood +1
   - **TALLER STILL**: Visible from the border · the real mood -1 *(if ignored)*

38. **Ministry of Propaganda** · 4 weeks · `leader.cutout`
   You have not been seen in public for three months. Rumour says you are a cardboard cut-out.
   - **APPEAR**: Real, waving, slightly pale · the real mood +3
   - **SEND THE CUT-OUT**: Nobody notices · the real mood -1 *(if ignored)*
   - **APPEAR ON A TANK**: Very real, very loud · your defence +1 · parade readiness +10

39. **Thunderhoof** · 4 weeks · `leader.horse`
   Your horse, Thunderhoof, would like a seat in the cabinet.
   - **YES**: The horse always votes with you · your defence +1 · the real mood -1 · it comes back
    - *8 weeks later:* **Cabinet Minister Thunderhoof** · 4 weeks · `leader.horse2`
       Thunderhoof has proposed his first law: oats for everyone.
       - **SIGN IT**: Oats for everyone. People are surprisingly happy · state budget -200 · the real mood +3 *(if ignored)*
       - **VETO THE HORSE**: The horse resigns, hurt · the real mood -1
       - **PRIME MINISTER**: The horse is promoted. The cabinet is not amused · your defence +1 · the real mood -2

   - **ON THURSDAYS**: Part-time minister · the real mood +1
   - **NO**: The horse sulks *(if ignored)*

40. **Calendar Commission** · 4 weeks · `leader.everytuesday`
   The Calendar Commission proposes moving your birthday to every Tuesday.
   - **AGREE**: Cake every week · state budget -200 · the real mood -3
   - **ONCE A MONTH**: A reasonable amount of cake · the real mood -1
   - **ONCE A YEAR**: Very modest *(if ignored)*

41. **State Radio** · 4 weeks · `leader.successor`
   A child asked on the radio who will be Leader after you. The child is now very famous.
   - **PRAISE THE CHILD**: A curious mind · the real mood +2
   - **"NOBODY. EVER."**: The guard nods firmly · your defence +1 · the real mood -2 *(if ignored)*
   - **BLAME THE PRESS**: It was their radio · suspicion of Propaganda +5

## Arriving from other desks

- **Ministry of the Treasury** · 4 weeks · `leader.roof`
   [sender] asks who should repair the palace roof: a roofer (900), or your cousin (3,000).
   - **MY COUSIN**: Family first · state budget -400 · the real mood -2 *(if ignored)*
   - **THE ROOFER**: Your cousin sulks at dinner · the real mood +2
   - **SPLIT THE DIFFERENCE**: A lot of difference · +100 to your ledger · a trace · +100 for the sender · a trace

- **Ministry of the Army** · 4 weeks · `leader.guardmove`
   [sender] asks to take command of your palace guard. For efficiency.
   - **AGREE**: Very efficient. The Army owes you · Army owes you a favour
   - **REFUSE**: The guard is touched · your defence +1 *(if ignored)*
   - **ASK WHY**: Suspicion falls on the Army · suspicion of Army +6

- **Secret Police** · 4 weeks · `leader.truemood`
   [sender] sends you the true mood survey. The people are unhappy.
   - **THANK THE POLICE**: Honesty is rewarded · Secret Police owes you a favour
   - **SHRED IT**: The people stay unhappy · the real mood -2 *(if ignored)*
   - **IMPROVE THINGS**: A holiday and cheap bread · state budget -300 · the real mood +4

- **Ministry of Propaganda** · 4 weeks · `leader.speech`
   [sender] asks you to approve the theme of your New Year speech: "More of the Same".
   - **APPROVE**: More of the same it is · the real mood -2 *(if ignored)*
   - **EVEN MORE**: The palace guard loves it · your defence +1 · the real mood -3
   - **SOMETHING NEW**: Nervous excitement in the streets · the real mood +3
