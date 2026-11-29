# Report cards: Army

Mark anything that is not funny, too strong, or too weak. "(if ignored)" is what happens when the report expires.

## Cards drawn at this desk

1. **Office of the Great Leader** · 4 weeks · `army.cardboard`
   The Great Leader requests 300 tanks for the birthday parade. The army has 212 tanks.
   _Cardboard tanks cost 5 each._
   - **CARDBOARD TANKS**: Risky · +40 to your ledger · a trace · parade readiness +10
   - **ALL 212 TANKS**: No tanks at the borders · suspicion -2 · parade readiness +10 · army loyalty -2
   - **A SMALLER PARADE**: suspicion +5 *(if ignored)*

2. **Colonel Brask, 4th Tank Regiment** · 5 weeks · `army.medal`
   Colonel Brask asks for a medal for bravery. Witnesses confirm he was very brave at the officers' buffet.
   - **PIN THE MEDAL**: The 4th Regiment remembers you · support for your coup +1
   - **TELL THE LEADER**: The Leader enjoys the story · suspicion -3
   - **IGNORE HIM**: army loyalty -2 *(if ignored)*

3. **Quartermaster, 3rd Tank Division** · 4 weeks · `army.boots`
   The 3rd Tank Division requests new boots. The boots requested are gold.
   - **ASK THE TREASURY**: goes to the Treasury
    - *sent to the Treasury:* **Ministry of the Army** · 4 weeks · `treasury.boots`
       [sender] requests 500 for gold boots for the 3rd Tank Division, "plus a little extra for paperwork".
       - **PAY IT STRAIGHT**: The boots shine · state budget -300
       - **PAD THE BILL**: You both profit · +80 to your ledger · a trace · +80 for the sender · a trace
       - **REFUSE**: The Army sulks · army loyalty -3 *(if ignored)*

   - **MARCH BAREFOOT**: The soldiers grumble · army loyalty -4 *(if ignored)*

4. **General Volk** · 5 weeks · `army.chest`
   General Volk has run out of room on his chest for medals. He requests permission to grow a second chest.
   - **ALLOW A CAPE**: More room for medals. Volk remembers you · support for your coup +1
   - **MEDALS ON THE BACK**: He is now decorated from behind
   - **NO MORE MEDALS**: The generals are offended · army loyalty -3 *(if ignored)*

5. **Supply Office** · 4 weeks · `army.camouflage`
   The new camouflage uniforms work so well that two regiments cannot be found.
   - **LOOK HARDER**: They were in the canteen *(if ignored)*
   - **ORDER MORE**: The supplier is grateful. The parade looks empty · +70 to your ledger · a trace · parade readiness -5
   - **DECLARE VICTORY**: An invisible army, never defeated · suspicion -3

6. **General Staff** · 4 weeks · `army.wargames`
   This year's war games ended in defeat for both sides. Each side blames the referee.
   - **PROMOTE REFEREE**: Both sides calm down · army loyalty +2
   - **PUNISH BOTH SIDES**: The Leader likes discipline · suspicion -2 · army loyalty -4
   - **ANNOUNCE A VICTORY**: suspicion -3 · parade readiness +5 *(if ignored)*

7. **1st Tank Regiment** · 4 weeks · `army.namesake`
   A tank has been named after [the Leader]. It broke down during its first parade, in front of the cameras.
   - **TOW IT PROUDLY**: Majestic, slowly · parade readiness +5 *(if ignored)*
   - **RENAME IT**: It is now named after the Treasury minister · suspicion of Treasury +3
   - **BLAME SABOTAGE**: goes to the Secret Police
    - *sent to the Secret Police:* **Ministry of the Army** · 4 weeks · `police.tank`
       [sender] reports sabotage of the tank named after the Leader. Your agents find it simply ran out of fuel.
       - **ARREST A MECHANIC**: Sabotage it is · suspicion -2 · the real mood -2
       - **REPORT THE TRUTH**: The Army looks foolish · suspicion of Army +5
       - **CLOSE THE CASE**: The Army owes you one · Army owes you a favour *(if ignored)*


8. **Recruiting Office** · 5 weeks · `army.conscripts`
   This year's conscripts are between 9 and 81 years old. The recruiting office says it met its target.
   - **SEND THE OLD HOME**: Grandmothers rejoice · army loyalty -2 · the real mood +3
   - **SEND THE YOUNG HOME**: Schools reopen · the real mood +3 · tanks -5
   - **KEEP EVERYONE**: A very mixed army · army loyalty +2 · the real mood -4 *(if ignored)*

9. **An officer you trust** · 4 weeks · `army.toast`
   Officers in the 2nd Armoured mess have been toasting "the future". Nobody says whose.
   - **JOIN A TOAST**: Glasses are raised to you · suspicion +4 · support for your coup +1 · it comes back
    - *6 weeks later:* **An officer you trust** · 4 weeks · `army.toast2`
       The officers who toasted "the future" ask, quietly, when the future is.
       - **SOON**: They polish their tanks · suspicion +3 · support for your coup +1
       - **REPORT THEM**: The Leader thanks you. The barracks do not · suspicion -4 · support for your coup -1
       - **NOT YET**: Some lose interest · support for your coup -1 *(if ignored)*

   - **REPORT THE TOASTS**: The officers remember who told · suspicion -4 · army loyalty -3
   - **IGNORE IT**: Nothing happens *(if ignored)*

10. **Quartermaster General** · 4 weeks · `army.fuel`
   The tanks have no fuel. The fuel was sold to buy fuel.
   - **ASK THE TREASURY**: goes to the Treasury
    - *sent to the Treasury:* **Ministry of the Army** · 4 weeks · `treasury.fuel`
       [sender] requests 600 for tank fuel. The previous fuel was sold to buy fuel.
       - **PAY**: The tanks roll again · state budget -300 · army loyalty +2
       - **PAY, WITH A MARGIN**: You both profit · +60 to your ledger · a trace · +60 for the sender · a trace
       - **REFUSE**: The tanks stay parked · army loyalty -3 *(if ignored)*

   - **PUSH THE TANKS**: The soldiers are very fit now · army loyalty -2 *(if ignored)*
   - **SELL MORE FUEL**: There is never enough fuel to sell · +80 to your ledger · a trace

11. **Border Post No. 6** · 4 weeks · `army.border`
   The neighbouring country has moved the border three metres. Or we did. The map is unclear.
   - **PUSH IT BACK**: Two tanks get lost on the way · tanks -10 · parade readiness -5
   - **DRAW A NEW MAP**: The nation has grown three metres · suspicion -2
   - **IGNORE IT**: Nothing happens *(if ignored)*

12. **Parade Committee** · 4 weeks · `army.rain`
   Forecast: rain on parade day. The parade cannot be moved. The rain cannot be arrested.
   - **PARADE ANYWAY**: Wet, loyal and loud · parade readiness +10 · army loyalty -2 *(if ignored)*
   - **UMBRELLA PARADE**: Oddly beautiful · parade readiness +5 · the real mood +2
   - **POSTPONE IT**: The Leader hates postponing · suspicion +4

13. **General Staff** · 5 weeks · `army.cavalry`
   The cavalry asks to be given tanks. The tank regiment asks to be given horses.
   - **SWAP THEM**: Everyone is delighted. The parade is chaos · army loyalty +2 · parade readiness -5
   - **ONE HORSE PER TANK**: For emergencies · the real mood +1
   - **NO CHANGE**: army loyalty -2 *(if ignored)*

14. **Officers' Canteen** · 4 weeks · `army.chef`
   The army chef has been promoted to general. He kept serving soup all through the shelling exercise.
   - **SALUTE HIM**: The kitchen is honoured · army loyalty +2 *(if ignored)*
   - **HIRE HIM YOURSELF**: His soup wins officers over to you · -40 from your ledger · support for your coup +1
   - **DEMOTE HIM**: The soup gets worse · army loyalty -3

15. **Military Research Institute** · 5 weeks · `army.magnet`
   Scientists have built a secret weapon. It is a very large magnet. Everything metal in the lab is now stuck to it.
   - **FUND IT**: Two tanks are already stuck to it · tanks -10 · it comes back
    - *8 weeks later:* **Military Research Institute** · 4 weeks · `army.magnet2`
       The secret magnet has grown. It has now attracted a tram, a bridge and the Minister of Weather's car.
       - **SWITCH IT OFF**: Everything falls down at once · tanks +10 · the real mood -2 *(if ignored)*
       - **POINT IT ABROAD**: The neighbours lose their cutlery · suspicion -2 · the real mood +2
       - **SELL IT**: Delivery is difficult · +120 to your ledger · a trace

   - **SELL IT ABROAD**: The buyer arrives with a lorry · +120 to your ledger · a trace
   - **SHOW THE LEADER**: The Leader's medals stick to it · suspicion -3 *(if ignored)*

16. **Military Police** · 4 weeks · `army.deserter`
   A deserter has come back after twenty years. He says he was looking for the canteen.
   - **GIVE HIM A MEDAL**: Loyalty, eventually · army loyalty +2 · the real mood +1
   - **PUT HIM ON TRIAL**: The Leader approves · suspicion -2 · army loyalty -2
   - **MAKE HIM A GUIDE**: He still cannot find the canteen *(if ignored)*

17. **Office of the Great Leader** · 5 weeks · `army.uniform`
   [the Leader] has designed a new uniform. It has forty buttons and no way in.
   - **ISSUE IT**: Soldiers are sewn into it · suspicion -3 · army loyalty -3 *(if ignored)*
   - **GUARDS ONLY**: The palace guard suffers instead · suspicion -2
   - **ADD A ZIP**: The soldiers are grateful. The Leader is not · suspicion +3 · army loyalty +2

18. **Recruiting Office** · 4 weeks · `army.poster`
   Propaganda's new recruiting poster shows a soldier holding his rifle backwards.
   - **ASK FOR A REPRINT**: goes to the Propaganda
    - *sent to the Propaganda:* **Ministry of the Army** · 4 weeks · `propaganda.poster`
       [sender] complains that your recruiting poster shows a soldier holding his rifle backwards.
       - **REPRINT IT**: suspicion -2
       - **CALL IT TACTICAL**: A new tactic is born · the real mood +2 *(if ignored)*
       - **BILL THE ARMY**: Reprints are expensive · +60 to your ledger · a trace

   - **TRAIN IT THAT WAY**: To match the poster · army loyalty -2 · parade readiness +5
   - **LEAVE IT**: Citizens enjoy the poster · the real mood +2 *(if ignored)*

19. **Housing Office of the Army** · 5 weeks · `army.dachas`
   Every colonel has been given a dacha. There are more dachas than colonels. There are more colonels than soldiers.
   - **PROMOTE SOLDIERS**: Everyone is a colonel now · army loyalty +3
   - **TAKE A DACHA**: It has a lake · +100 to your ledger · a trace
   - **COUNT AGAIN**: There are even more colonels *(if ignored)*

20. **Admiral of the Navy** · 5 weeks · `army.submarine`
   [nation] has bought a submarine. [nation] does not have a coast.
   - **DIG A LAKE**: The admiral weeps with joy · state budget -400 · army loyalty +3
   - **PUT IT ON WHEELS**: The star of every parade · parade readiness +10 *(if ignored)*
   - **SELL IT**: +130 to your ledger · a trace

21. **Office of the Great Leader** · 4 weeks · `army.lines`
   [the Leader] wants proof of the army's loyalty. Proposal: every soldier writes "I love the Leader" a hundred times.
   - **ORDER IT**: Hands ache across the nation · suspicion -3 · army loyalty -3
   - **A THOUSAND TIMES**: Love is measured in ink · suspicion -5 · army loyalty -5
   - **ONCE, NEATLY**: The soldiers like you for it · suspicion +3 · army loyalty +2 *(if ignored)*

22. **Military Intelligence** · 4 weeks · `army.spy`
   A spy from the neighbouring country was caught photographing our tanks. He says they are the funniest tanks he has ever seen.
   - **EXPEL HIM**: Nothing happens *(if ignored)*
   - **SELL HIM BACK**: For a good price and a case of wine · +90 to your ledger · a trace
   - **HAND HIM OVER**: goes to the Secret Police
    - *sent to the Secret Police:* **Ministry of the Army** · 4 weeks · `police.spy`
       [sender] hands over a foreign spy who finds our tanks funny. He wants to defect, mainly for the food.
       - **TURN HIM**: He reports on the Army now · a file on Army
       - **LOCK HIM UP**: The Leader is pleased · suspicion -3
       - **SEND HIM HOME**: He takes some food with him *(if ignored)*


23. **Military Band** · 5 weeks · `army.band`
   The military band knows only one tune. It is the previous Leader's anthem.
   - **TEACH A NEW ONE**: suspicion -2 · state budget -100
   - **PLAY IT SLOWER**: Nobody can tell *(if ignored)*
   - **FIRE THE BAND**: Parades are very quiet now · suspicion -2 · parade readiness -10

24. **Quartermaster General** · 4 weeks · `army.leftboots`
   A shipment of 10,000 boots has arrived. All of them are for the left foot.
   - **SEND THEM BACK**: The supplier is on holiday, forever *(if ignored)*
   - **A HOPPING DRILL**: A proud new parade step · parade readiness +5 · army loyalty -1
   - **SELL THEM**: To one-legged collectors · +70 to your ledger · a trace

25. **General Staff** · 5 weeks · `army.generals`
   Count of generals: 340. Count of tanks: 212. Every general wants his own tank.
   - **HAND OUT TANKS**: Generals everywhere, in tanks · army loyalty +4 · parade readiness -5
   - **RETIRE 100 GENERALS**: 100 angry pensioners · army loyalty -5 · state budget +200
   - **SHARE THE TANKS**: Two generals per hatch · army loyalty -1 *(if ignored)*

26. **State Medal Factory** · 4 weeks · `army.chocomedals`
   The medal factory has run out of metal. It asks permission to make medals from chocolate.
   - **CHOCOLATE**: Medals melt in summer · the real mood +2 · army loyalty -2 *(if ignored)*
   - **MELT OLD MEDALS**: A few go missing on the way · +80 to your ledger · a trace
   - **WOODEN MEDALS**: Splinters of honour · army loyalty -1

27. **Air Defence Command** · 4 weeks · `army.alarm`
   The early warning system has warned of an attack 41 times this year. There were no attacks. The system is very proud of itself.
   - **REWARD IT**: Vigilance! · army loyalty +1 *(if ignored)*
   - **SWITCH IT OFF**: The Leader feels unprotected · suspicion +3
   - **SELL SPARE ALARMS**: To nervous neighbours · +60 to your ledger · a trace

28. **Office of the Great Leader** · 4 weeks · `army.nephew`
   [the Leader]'s nephew has joined the army as a field marshal. He is nine.
   - **SALUTE HIM**: The officers grit their teeth · suspicion -4 · army loyalty -3 *(if ignored)*
   - **GIVE HIM A TANK**: He drives it into a fountain · suspicion -6 · tanks -1
   - **MAKE HIM A PRIVATE**: The barracks cheer. The Leader does not · suspicion +6 · army loyalty +2

29. **Quartermaster General** · 4 weeks · `army.coffee`
   Soldiers complain that the coffee tastes of diesel. The tank crews complain that the diesel tastes of coffee.
   - **SWAP THEM BACK**: army loyalty +2
   - **MORE COFFEE**: Morale rises, nobody sleeps · state budget -100 · army loyalty +3
   - **A NEW SLOGAN**: "Fuelled by loyalty" · suspicion -2 *(if ignored)*

30. **Office of the Great Leader** · 5 weeks · `army.repaint`
   The Great Leader's favourite colour has changed. All 212 tanks must be repainted.
   - **REPAINT**: The Leader is pleased · suspicion -3 · state budget -300
   - **HALF OF THEM**: Two-tone tanks
   - **NOT AGAIN**: suspicion +5 *(if ignored)*

31. **Statue Guard Company** · 4 weeks · `army.statue`
   Soldiers guarding the Leader's statue have saluted it so often that their arms are stuck.
   - **ROTATE GUARDS**: Fresh arms · army loyalty +2
   - **USE LEFT ARMS**: Doubles the capacity *(if ignored)*
   - **A SALUTING STATUE**: It salutes back · state budget -200 · the real mood +3

32. **Veterans of the Glorious Victory** · 5 weeks · `army.veterans`
   Veterans of the Glorious Victory ask for their pensions. The records say the victory never happened.
   - **ASK THE TREASURY**: goes to the Treasury
    - *sent to the Treasury:* **Ministry of the Army** · 4 weeks · `treasury.veterans`
       [sender] requests pensions for veterans of a victory that, according to the records, never happened.
       - **PAY THEM**: Old soldiers smile · state budget -300 · the real mood +3
       - **PAY HALF**: The other half is shared out · +60 to your ledger · a trace · +60 for the sender · a trace
       - **REFUSE**: No victory, no pension · the real mood -3 *(if ignored)*

   - **HOLD A PARADE**: Victory, at last · parade readiness +10 · the real mood +2
   - **FIX THE RECORDS**: Now it happened · suspicion -2 *(if ignored)*

33. **Captain of the Palace Guard** · 4 weeks · `army.palaceguard`
   The palace guard asks to be moved under the Army. The Leader would prefer them under the bed.
   - **TAKE THEM**: The guard looks to you now · suspicion +5 · support for your coup +1
   - **SAY NO**: Nothing happens *(if ignored)*
   - **ASK THE LEADER**: goes to the Great Leader
    - *sent to the Great Leader:* **Ministry of the Army** · 4 weeks · `leader.guardmove`
       [sender] asks to take command of your palace guard. For efficiency.
       - **AGREE**: Very efficient. The Army owes you · Army owes you a favour
       - **REFUSE**: The guard is touched · your defence +1 *(if ignored)*
       - **ASK WHY**: Suspicion falls on the Army · suspicion of Army +6


34. **Quartermaster General** · 4 weeks · `army.rations`
   Field rations now contain one biscuit and a portrait of the Leader. The soldiers eat the portrait.
   - **MORE BISCUITS**: Fewer portraits are eaten · state budget -200 · army loyalty +3
   - **EDIBLE PORTRAITS**: The Leader is flattered · suspicion -2
   - **IT IS FINE**: Hungry soldiers grumble · army loyalty -3 *(if ignored)*

35. **Military Police** · 4 weeks · `army.cards`
   Officers are gambling tanks at cards. Colonel Brask has won eleven.
   - **CONFISCATE THEM**: Brask sulks · army loyalty -2 · tanks +10
   - **PLAY A HAND**: You win a tank and a lot of cash · +110 to your ledger · a trace
   - **IGNORE IT**: Tanks change hands · tanks -10 *(if ignored)*

36. **Office of the Great Leader** · 4 weeks · `army.inspection`
   [the Leader] will inspect the troops on Tuesday. The troops are on a farm, bringing in the harvest.
   - **BRING THEM BACK**: The harvest rots · suspicion -2 · the real mood -2
   - **DRESS UP FARMERS**: Fine soldiers. They smell of cows · parade readiness +5
   - **INSPECT THE FARM**: The Leader enjoys the cows, but asks questions · suspicion +3 · the real mood +2 *(if ignored)*

37. **Border Command** · 5 weeks · `army.minefield`
   Our minefield on the border has been very successful. It has stopped all of our own patrols.
   - **MAP IT**: Somebody has to walk it first · state budget -100
   - **MAKE IT A PARK**: A very exciting park · the real mood +3
   - **LEAVE IT**: Patrols refuse to go out · army loyalty -2 *(if ignored)*

38. **Military Academy** · 4 weeks · `army.play`
   Cadets at the academy have written a play about a brave general who saves the nation. The general looks a lot like you.
   - **ATTEND**: The cadets cheer for you · suspicion +3 · support for your coup +1
   - **BAN THE PLAY**: The cadets are hurt · army loyalty -2 *(if ignored)*
   - **SEND THE LEADER**: The general now looks like the Leader · suspicion -2

39. **Rocket Forces** · 4 weeks · `army.missile`
   The missile test was a complete success. The missile has not yet come down.
   - **CELEBRATE**: Fireworks, just in case · suspicion -2 · parade readiness +5
   - **TRACK IT**: It is going round the world · state budget -200
   - **DENY IT EXISTS**: What missile *(if ignored)*

40. **General Staff** · 4 weeks · `army.salute`
   Two regiments no longer speak to each other. One salutes for two seconds, the other for three.
   - **TWO SECONDS**: One regiment sulks · army loyalty -2 *(if ignored)*
   - **TWO AND A HALF**: Nobody is happy, so everyone is · army loyalty +2
   - **TEN SECONDS**: The Leader loves it. Arms ache · suspicion -3 · army loyalty -3

41. **Military Engineers** · 5 weeks · `army.bunker`
   The Leader's bunker is ready. It has a cinema, a ballroom and no door.
   - **ADD A DOOR**: state budget -200
   - **DON'T TELL ANYONE**: The Leader will find out, eventually *(if ignored)*
   - **KEEP THE ONLY KEY**: A door, and you hold the key · suspicion +3 · support for your coup +1

## Arriving from other desks

- **Ministry of the Treasury** · 4 weeks · `army.mint`
   [sender] asks for soldiers to end a strike at the Mint. The strikers are mostly elderly accountants.
   - **SEND A TANK**: The soldiers see who gives orders · support for your coup +1 · the real mood -4
   - **SEND A BAND**: The accountants dance · the real mood +3
   - **REFUSE**: Not the Army's problem *(if ignored)*

- **Ministry of Propaganda** · 4 weeks · `army.crowd`
   [sender] asks for 10,000 more soldiers to play cheerful citizens at the next rally.
   - **SEND THEM**: Soldiers smile on command · parade readiness +5 · army loyalty -2 *(if ignored)*
   - **SEND TANKS**: Cheerful tanks · parade readiness +10
   - **REFUSE**: Propaganda is left with a small crowd · suspicion of Propaganda +3

- **Ministry of Propaganda** · 4 weeks · `army.leaflets`
   [sender] asks the air force to drop leaflets over the neighbouring country again. Upwind, this time.
   - **FLY IT**: The pilots enjoy a day out · army loyalty +2
   - **DROP CAKE**: The neighbours love it · the real mood +2
   - **REFUSE**: Pilots are not postmen *(if ignored)*

- **Office of the Great Leader** · 4 weeks · `army.loyaltyparade`
   [sender] orders a parade to prove the Army's loyalty. Next Tuesday. Every tank.
   - **EVERY TANK**: The Leader is convinced · suspicion -3 · parade readiness +10
   - **MOST TANKS**: Some tanks are busy · parade readiness +5
   - **NOT TUESDAY**: The Leader wonders why · suspicion +5 *(if ignored)*
