/* 영어 사전. 한 줄에 '한국어 틀 ⇒ 영어'. # 은 숫자·식·분수, @ 는 색 이름 자리이고 $1·$2 는 나온 차례임. ~ 는 앞 숫자가 1이 아니면 s.
   문제나 화면 글을 바꾸면 여기에도 한 줄 넣고 node tests/en.js 로 빠진 글이 없는지 봄 */
window.EN_WORDS = String.raw`
다람 수학 마을 · #학년 #학기 수학 복습 ⇒ Daram Math Village · Grade $1 math review
다람 수학 마을 ⇒ Daram Math Village
#학년 #학기 수학 복습 ⇒ Grade $1, semester $2 math review
대결 ⇒ Battle
내 기록 ⇒ My record
설정 ⇒ Settings
가게 고르기 ⇒ Choose a shop
가게를 눌러 문제를 풀어 보세요. ⇒ Tap a shop to start.
별을 #개 더 모으면 마을에 <b>가로등</b>이 생겨요. ⇒ Collect $1 more star~ to add <b>street lamps</b> to the village.
별을 #개 더 모으면 마을에 <b>꽃밭</b>이 생겨요. ⇒ Collect $1 more star~ to add <b>flower beds</b> to the village.
별을 #개 더 모으면 마을에 <b>분수대</b>가 생겨요. ⇒ Collect $1 more star~ to add <b>a fountain</b> to the village.
별을 #개 더 모으면 마을에 <b>열기구</b>가 생겨요. ⇒ Collect $1 more star~ to add <b>a hot-air balloon</b> to the village.
별을 #개 더 모으면 마을에 <b>풍차</b>가 생겨요. ⇒ Collect $1 more star~ to add <b>a windmill</b> to the village.
별을 #개 더 모으면 마을에 <b>연</b>이 생겨요. ⇒ Collect $1 more star~ to add <b>a kite</b> to the village.
별을 #개 더 모으면 마을에 <b>불꽃놀이</b>가 생겨요. ⇒ Collect $1 more star~ to add <b>fireworks</b> to the village.
마을이 모두 꾸며졌어요! ⇒ The village is fully decorated!
마을에 <b>가로등</b>이 생겼어요! ⇒ <b>Street lamps</b> were added to the village!
마을에 <b>꽃밭</b>이 생겼어요! ⇒ <b>Flower beds</b> were added to the village!
마을에 <b>분수대</b>가 생겼어요! ⇒ <b>A fountain</b> was added to the village!
마을에 <b>열기구</b>가 생겼어요! ⇒ <b>A hot-air balloon</b> was added to the village!
마을에 <b>풍차</b>가 생겼어요! ⇒ <b>A windmill</b> was added to the village!
마을에 <b>연</b>이 생겼어요! ⇒ <b>A kite</b> was added to the village!
마을에 <b>불꽃놀이</b>가 생겼어요! ⇒ <b>Fireworks</b> were added to the village!
← 마을 ⇒ ← Village
← 나가기 ⇒ ← Exit
별 #개 중 #개 ⇒ $2 of $1 stars
#문제 중 #번째 ⇒ Problem $2 of $1
#단계 ⇒ Level $1
확인 ⇒ Check
힌트 ⇒ Hint
다음 문제 ⇒ Next
결과 보기 ⇒ See results
지우기 ⇒ Delete
답 칸 ⇒ Answer box
가로 답 칸 ⇒ Width answer box
세로 답 칸 ⇒ Height answer box
몫 답 칸 ⇒ Quotient answer box
남는 양 답 칸 ⇒ Amount left answer box
자연수 부분 ⇒ Whole number part
분자 ⇒ Numerator
분모 ⇒ Denominator
가분수나 약분하지 않은 분수로 써도 돼요. ⇒ Improper or unsimplified fractions are fine too.
다시 풀어 맞혔어요! ⇒ You got it on the second try!
맞았어요! ⇒ Correct!
다시 생각해 봐요. ⇒ Think again.
한 번 더 풀어 보세요. 힌트를 봐도 좋아요. ⇒ Try once more. You can use the hint.
정답을 함께 살펴봐요. ⇒ Let's look at the answer together.
빈칸을 모두 채워 주세요. ⇒ Fill in every box.
분자와 분모를 모두 써 주세요. 분모에는 0을 쓸 수 없어요. ⇒ Fill in both the numerator and the denominator. The denominator cannot be 0.
지금 나가면 이번에 푼 문제는 기록되지 않아요. 나갈까요? ⇒ If you leave now, this round will not be saved. Leave?
지금 나가면 이번 대결이 끝나요. 나갈까요? ⇒ If you leave now, this battle will end. Leave?
틀린 문제 다시 풀기 ⇒ Retry missed problems
틀린 문제 다시 풀기 (#) ⇒ Retry missed problems ($1)
결과 ⇒ Results
다시 풀기 결과 ⇒ Retry results
<b>#문제 중 #문제</b>를 한 번에 맞혔어요. ⇒ You got <b>$2 of $1</b> right on the first try.
다시 풀어 별을 하나 더 얻었어요! ⇒ You earned one more star by retrying!
다음 단계로 ⇒ Next level
다른 가게 가기 ⇒ Go to another shop
새 문제로 한 번 더 ⇒ Play again with new problems
단계 고르기 ⇒ Choose a level
다시 볼 문제 ⇒ Problems to review
선생님께 이 화면을 보여 드려요 ⇒ Show this screen to your teacher
단원 ⇒ Unit
단계 ⇒ Level
한 번에 #/# ⇒ First try $1/$2
아직 ⇒ Not yet
가장 잘한 기록이 보여요. 기록은 이 기기의 브라우저에만 남아요. ⇒ This shows your best record. Records stay only in this browser on this device.
이 기기에만 적용돼요 ⇒ Applies to this device only
한 단계 문제 수 ⇒ Problems per level
#문제 ⇒ $1 problems
지금은 주소에 적힌 문제 수가 먼저 쓰여요. ⇒ The number in the web address is being used right now.
힌트 단추 ⇒ Hint button
보이기 ⇒ Show
숨기기 ⇒ Hide
효과음 ⇒ Sound effects
끄기 ⇒ Off
켜기 ⇒ On
대결 방식 (짝·모둠) ⇒ Battle mode (pairs and groups)
켜져 있어요. 마을 화면 위쪽의 [대결]을 눌러 시작해요. ⇒ It is on. Tap [Battle] at the top of the village screen to start.
지금은 꺼져 있어요. [보이기]를 누르면 마을 화면에 [대결] 단추가 생겨요. ⇒ It is off. Tap [Show] to add a [Battle] button to the village screen.
단원 바로 열기 주소 ⇒ Direct link to a level
바로 열기 주소 ⇒ Direct link
학생에게 특정 단계를 바로 열어 주고 싶을 때 써요. ⇒ Use this link to open one level right away for your students.
기록 지우기 ⇒ Erase records
별과 기록 모두 지우기 ⇒ Erase all stars and records
별과 기록을 모두 지울까요? 되돌릴 수 없어요. ⇒ Erase all stars and records? This cannot be undone.
열기구 대결 ⇒ Balloon Battle
맞힌 만큼 열기구가 날아가요 ⇒ Each right answer lifts your balloon
짝 대결 ⇒ Pair battle
한 화면을 둘이 나눠 써요. 같은 문제를 각자 풀어요. ⇒ Two players share one screen and solve the same problem.
모둠 대결 ⇒ Group battle
칠판에 띄워요. 모둠판에 답을 쓰고 함께 확인해요. ⇒ Show it on the board. Groups write answers on whiteboards and check together.
전체 ⇒ All
섞어서 ⇒ Mixed
문제 수 ⇒ Number of problems
모둠 수 ⇒ Number of groups
#모둠 ⇒ $1
✓ #모둠 ⇒ ✓ $1
생각할 시간 ⇒ Thinking time
#분 ⇒ $1 min
재지 않기 ⇒ No timer
먼저 맞힌 사람에게 #점 더 ⇒ Extra point for answering first
안 주기 ⇒ No
주기 ⇒ Yes
짝 대결은 태블릿이나 컴퓨터처럼 넓은 화면에서 할 수 있어요. ⇒ Pair battle needs a wide screen, such as a tablet or computer.
대결 시작 ⇒ Start battle
왼쪽 ⇒ Left
오른쪽 ⇒ Right
왼쪽 #점 ⇒ Left $1 pt~
오른쪽 #점 ⇒ Right $1 pt~
모르겠어요 ⇒ Skip
도착 ⇒ Finish
출발 ⇒ Start
풀이 ⇒ Solution
#점 ⇒ $1 pt~
+#점 ⇒ +$1 pt~
풀이를 함께 봐요. ⇒ Let's read the solution.
친구를 기다려요 ⇒ Waiting for your partner
다시 생각해 봐요. 한 번 더 할 수 있어요. ⇒ Think again. You have one more try.
# / #번 문제 ⇒ Problem $1 / $2
마지막 문제는 #점! ⇒ Last problem: $1 pt~!
모둠판에 답을 쓰거나 그려요 ⇒ Write or draw your answer on the group board
정답 보기 ⇒ Show answer
모두 맞음 ⇒ All correct
맞힌 모둠을 눌러요 ⇒ Tap the groups that got it right
답을 들어 주세요! ⇒ Hold up your answers!
대결 결과 ⇒ Battle results
모두 비겼어요! ⇒ It's a tie!
다음에 다시 해 봐요! ⇒ Try again next time!
둘이 함께 모은 점수는 <b>#점</b>이에요. ⇒ Together you two scored <b>$1</b>.
우리 반이 함께 모은 점수는 <b>#점</b>이에요. ⇒ Together our class scored <b>$1</b>.
한 번 더 ⇒ Play again
대결 바꾸기 ⇒ Change battle
함께 다시 볼 문제 ⇒ Problems to review together
이 게임은 자바스크립트가 켜져 있어야 해요. ⇒ This game needs JavaScript.

분수의 나눗셈 ⇒ Dividing Fractions
공간과 입체 ⇒ Space and Solids
소수의 나눗셈 ⇒ Dividing Decimals
비례식과 비례배분 ⇒ Proportions and Sharing
원의 둘레와 넓이 ⇒ Circles
원기둥, 원뿔, 구 ⇒ Cylinders, Cones, Spheres
주스 가게 ⇒ Juice Shop
쌓기나무 건축소 ⇒ Cube Builders
리본 공장 ⇒ Ribbon Factory
물감 연구소 ⇒ Paint Lab
굴렁쇠 경기장 ⇒ Hoop Arena
도형 박물관 ⇒ Shape Museum

주스를 컵에 나누어 담으며 (분수)÷(분수)를 익혀요. ⇒ Pour juice into cups to practice fraction ÷ fraction.
컵에 딱 맞게 담기 ⇒ Fill the cups exactly
몫이 자연수인 (분수)÷(분수) ⇒ Fraction ÷ fraction with a whole number answer
마지막 컵은 얼마만큼? ⇒ How full is the last cup?
몫이 분수인 나눗셈 ⇒ Division with a fraction answer
물병을 가득 채우면? ⇒ Filling the whole bottle
전체를 구하는 나눗셈, 곱셈으로 바꾸기 ⇒ Finding the whole; changing division to multiplication
주스 # L를 한 컵에 # L씩 담아요. ⇒ Pour $1 L of juice into cups of $2 L each.
컵 몇 개에 담을 수 있나요? ⇒ How many cups can you fill?
컵 몇 개만큼 담을 수 있나요? ⇒ How many cups does it make? (Use a fraction.)
개 ⇒ 
아래 단추로 주스와 컵을 같은 크기의 칸으로 나누어 보세요. (주스 칸 수) ÷ (컵 칸 수)를 구해요. ⇒ Use the buttons to cut the juice and the cup into equal parts. Then find (juice parts) ÷ (cup parts).
마지막 컵은 가득 차지 않아요. 칸으로 나누어 (주스 칸 수) ÷ (컵 칸 수)를 분수로 나타내 보세요. ⇒ The last cup is not full. Cut into equal parts and write (juice parts) ÷ (cup parts) as a fraction.
통분하면 #이에요. # ⇒ With a common denominator: $1. $2
통분하면 #이에요. ⇒ With a common denominator: $1.
그만큼 담으려면 주스가 모자라요. ⇒ There is not enough juice for that many.
그만큼 담으면 주스가 남아요. ⇒ There would still be juice left over.
칸에 딱 맞지 않아요. 다른 크기로 나누어 보세요. ⇒ The parts do not fit exactly. Try another size.
주스는 <b>#칸</b>, 컵은 <b>#칸</b>이에요. ⇒ The juice is <b>$1 part~</b> and the cup is <b>$2 part~</b>.
칸 나누어 보기 ⇒ Cut into parts
#분의 # L 칸 ⇒ $2/$1 L parts
그대로 ⇒ No cuts
주스 ⇒ Juice
컵 한 개 ⇒ One cup
주스와 컵의 양을 나타낸 막대 ⇒ Bars showing the juice and one cup
큰 물병의 #만큼 채우는 데 주스 # L가 들었어요. ⇒ It took $2 L of juice to fill $1 of a large bottle.
물병 하나를 가득 채우려면 주스가 몇 L 필요한가요? ⇒ How many liters of juice fill the whole bottle?
물병을 #칸으로 보면 #칸이 # L예요. 한 칸을 먼저 구하고 #배 해요. 식으로는 #이에요. ⇒ Split the bottle into $1 equal parts: $2 of them hold $3 L. Find one part first, then multiply by $4. As an equation: $5.
한 칸은 # (L), #칸은 # L예요. ⇒ One part is $1 L, and $2 parts are $3 L.
물병의 #칸 중 #칸이 찬 그림 ⇒ A bottle with $2 of $1 parts filled
가득 # L ⇒ Full: $1 L
가득 채우면 ? L ⇒ Full: ? L
계산 방법이 바른 것은 무엇일까요? ⇒ Which method is correct?
어떤 곱셈으로 바꿀 수 있을까요? ⇒ Which multiplication is it the same as?
나누어지는 수는 그대로 두고, 나누는 수만 바꾸어요. ⇒ Keep the first number. Flip only the divisor.
나누어지는 수는 그대로 두어요. ⇒ Keep the first number as it is.
나누어지는 수가 아니라 <b>나누는 수</b>의 분모와 분자를 바꾸어요. ⇒ Flip the <b>divisor</b>, not the first number.
나누어지는 수의 분모와 분자를 바꾼 것 같아요. 바꾸는 쪽은 <b>나누는 수</b>예요. ⇒ It looks like you flipped the first number. Flip the <b>divisor</b>.
나눗셈을 곱셈으로 바꿀 때는 나누는 수의 분모와 분자를 바꾸어야 해요. ⇒ To change division to multiplication, flip the divisor.
그대로 곱한 것 같아요. 나누는 수의 분모와 분자를 바꾼 뒤 곱해요. ⇒ It looks like you multiplied without flipping. Flip the divisor, then multiply.

모양을 돌려 보고 직접 쌓으며 위·앞·옆 모양을 익혀요. ⇒ Turn and build cube stacks to learn top, front and side views.
몇 개로 쌓았을까? ⇒ How many cubes?
쌓기나무의 개수 구하기 ⇒ Counting the cubes in a stack
앞과 옆에서 보면? ⇒ From the front and side
위에서 본 모양의 수로 앞·옆 모양 그리기 ⇒ Drawing front and side views from a numbered top view
설계도대로 쌓기 ⇒ Build from the plan
위·앞·옆 모양을 보고 쌓기 ⇒ Building from top, front and side views
쌓은 모양과 위에서 본 모양을 보고 ⇒ Look at the stack and its top view.
쌓은 모양과 위에서 본 모양을 보고 쌓기나무가 몇 개인지 구해 보세요. ⇒ Look at the stack and its top view. How many cubes are there?
쌓기나무가 몇 개인지 구해 보세요. ⇒ How many cubes are there?
위에서 본 모양의 칸마다 몇 층인지 세어 모두 더해요. 모양을 돌려 보면 뒤쪽도 보여요. ⇒ Count the height of each square in the top view and add them all. Turn the stack to see the back.
뒤에 숨은 쌓기나무가 있어요. 모양을 돌려 보세요. ⇒ Some cubes are hidden at the back. Turn the stack.
같은 쌓기나무를 두 번 세지 않았는지 확인해 보세요. ⇒ Check that you did not count a cube twice.
위에서 본 모양에 쌓은 개수를 썼어요. ⇒ The numbers on the top view show how many cubes are stacked.
<b>앞</b>과 <b>옆</b>에서 본 모양을 칸을 눌러 칠해 보세요. ⇒ Tap the squares to color in the <b>front</b> and <b>side</b> views.
앞과 옆의 칸을 눌러 칠해 보세요. ⇒ Tap the squares to color the front and side views.
앞은 세로줄마다, 옆은 가로줄마다 가장 큰 수만큼 보여요. 옆에서 보면 <b>앞줄이 왼쪽</b>에 와요. ⇒ The front view shows the biggest number in each column, and the side view the biggest in each row. From the side, <b>the front row is on the left</b>.
줄마다 <b>가장 높은 층</b>만큼 보여요. 더한 수가 아니에요. ⇒ Each line shows its <b>tallest stack</b>, not the sum.
앞은 맞았어요. 옆에서 본 모양을 다시 살펴보세요. ⇒ The front view is right. Look at the side view again.
옆은 맞았어요. 앞에서 본 모양을 다시 살펴보세요. ⇒ The side view is right. Look at the front view again.
칸을 누르면 그 높이까지 칠해져요. 한 번 더 누르면 한 층 줄어요. ⇒ Tap a square to color up to that height. Tap again to lower it by one.
설계도의 <b>위·앞·옆</b> 모양이 모두 맞도록 ⇒ Match the <b>top, front and side</b> views in the plan.
설계도의 <b>위·앞·옆</b> 모양이 모두 맞도록 쌓기나무를 쌓아 보세요. ⇒ Stack cubes to match the <b>top, front and side</b> views in the plan.
쌓기나무를 쌓아 보세요. ⇒ Stack the cubes.
앞이나 옆에서 #층으로 보이는 줄부터 정해요. 그 줄은 모두 #층이에요. ⇒ Start with a line that looks $1 high from the front or side. Every stack in that line is $2 high.
그림처럼 쌓으면 위·앞·옆 모양이 모두 맞아요. 세 모양만 맞으면 다르게 쌓아도 정답이에요. ⇒ This stack matches all three views. Any other stack that matches all three is also correct.
앞에서 보면 왼쪽에서 첫 번째 줄이 #층이에요. 설계도에는 #층이에요. ⇒ From the front, the first column from the left is $1 high. In the plan it is $2.
앞에서 보면 왼쪽에서 두 번째 줄이 #층이에요. 설계도에는 #층이에요. ⇒ From the front, the second column from the left is $1 high. In the plan it is $2.
앞에서 보면 왼쪽에서 세 번째 줄이 #층이에요. 설계도에는 #층이에요. ⇒ From the front, the third column from the left is $1 high. In the plan it is $2.
옆에서 보면 왼쪽에서 첫 번째 줄이 #층이에요. 설계도에는 #층이에요. ⇒ From the side, the first column from the left is $1 high. In the plan it is $2.
옆에서 보면 왼쪽에서 두 번째 줄이 #층이에요. 설계도에는 #층이에요. ⇒ From the side, the second column from the left is $1 high. In the plan it is $2.
옆에서 보면 왼쪽에서 세 번째 줄이 #층이에요. 설계도에는 #층이에요. ⇒ From the side, the third column from the left is $1 high. In the plan it is $2.
설계도 ⇒ Plan
칸을 눌러 층수 바꾸기 ⇒ Tap a square to change its height
(지금 #개) ⇒ (now $1)
이렇게 쌓은 모양이에요. ⇒ This is the stack.
쌓기나무로 쌓은 모양 ⇒ A stack of cubes
위 ⇒ Top
앞 ⇒ Front
옆 ⇒ Side
← 옆 ⇒ ← Side
↑ 앞 ⇒ ↑ Front
↺ 돌려 보기 ⇒ ↺ Turn
돌려 보기 ↻ ⇒ Turn ↻
뒤에서 #번째 줄 왼쪽에서 #번째 칸 #층 ⇒ Row $1 from the back, column $2 from the left, height $3
앞에서 본 모양 왼쪽에서 #번째 줄 #층 ⇒ Front view, column $1 from the left, height $2
옆에서 본 모양 왼쪽에서 #번째 줄 #층 ⇒ Side view, column $1 from the left, height $2

소수점을 옮기고 리본을 자르며 (소수)÷(소수)를 익혀요. ⇒ Move decimal points and cut ribbon to practice decimal ÷ decimal.
소수점 함께 옮기기 ⇒ Move the points together
(소수)÷(소수), (자연수)÷(소수) ⇒ Decimal ÷ decimal, whole number ÷ decimal
몇 명에게? 얼마나 남을까? ⇒ How many? How much is left?
나누어 주고 남는 양 구하기 ⇒ Finding what is left after sharing
어림해서 답하기 ⇒ Rounding the answer
몫을 반올림하기, 모두 담을 때 올림하기 ⇒ Rounding quotients; rounding up to pack everything
리본 # m를 # m씩 자르면 몇 도막이 되나요? ⇒ A ribbon is $1 m long. How many $2 m pieces can you cut?
리본 # m를 # m씩 자르면 몇 도막만큼인가요? ⇒ A ribbon is $1 m long. How many $2 m pieces is that? (Use a decimal.)
×# 단추로 소수점을 옮겨 보세요. ⇒ Use the ×$1 buttons to move the decimal points.
나누어지는 수 ⇒ Dividend
나누는 수 ⇒ Divisor
# 곱하기 ⇒ Multiply by $1
#로 나누기 ⇒ Divide by $1
몫이 같은 식: <b>#</b> ⇒ Same quotient: <b>$1</b>
두 수에 곱한 수가 달라서 몫이 바뀌어요. 똑같이 맞춰 보세요. ⇒ The two numbers were multiplied by different amounts, so the quotient changes. Make them match.
아직 나누는 수가 소수예요. 두 수에 #씩 더 곱해 보세요. ⇒ The divisor is still a decimal. Multiply both numbers by $1 again.
나누는 수 #가 자연수가 되도록 <b>두 수에 똑같이</b> #를 곱해요. ⇒ Multiply <b>both numbers</b> by $2 so that the divisor $1 becomes a whole number.
두 수에 #를 곱하면 # ⇒ Multiply both numbers by $1: $2
숫자는 맞았는데 소수점 위치가 달라요. 두 수에 <b>같은 수</b>를 곱했는지 확인해 보세요. ⇒ The digits are right, but the decimal point is in the wrong place. Did you multiply both numbers by <b>the same number</b>?
리본 # m ⇒ Ribbon: $1 m
리본 그림 ⇒ Picture of the ribbon
담는 그림 ⇒ Picture of the containers
리본 # m를 한 사람에게 # m씩 나누어요. ⇒ Share $1 m of ribbon, $2 m per person.
찰흙 # kg을 한 모둠에 # kg씩 나누어요. ⇒ Share $1 kg of clay, $2 kg per group.
보리차 # L를 한 통에 # L씩 나누어요. ⇒ Pour $1 L of barley tea into jars, $2 L per jar.
몇 명에게 나누어 줄 수 있고, 남는 양은 몇 m인가요? ⇒ How many people get some, and how many meters are left?
몇 모둠에 나누어 줄 수 있고, 남는 양은 몇 kg인가요? ⇒ How many groups get some, and how many kilograms are left?
몇 통에 나누어 담을 수 있고, 남는 양은 몇 L인가요? ⇒ How many jars can you fill, and how many liters are left?
명 ⇒ people
모둠 ⇒ groups
통 ⇒ jars
장 ⇒ bags
몫 ⇒ Quotient
남는 양 ⇒ Left over
몫을 자연수까지만 구해요. 남는 양은 #에서 나누어 준 양을 빼서 구해요. ⇒ Stop at the whole number part of the quotient. Subtract what you gave out from $1 to find what is left.
검산: # ⇒ Check: $1
검산해 보세요. #가 #가 되어야 해요. ⇒ Check your answer. $1 should equal $2.
몫은 맞았어요. #에서 #만큼 빼 보세요. ⇒ The quotient is right. Now subtract $2 from $1.
남는 양 #가 한 번에 나누는 양 #보다 커요(같아요). 더 나눌 수 있거나 소수점 위치가 틀렸어요. ⇒ The amount left ($1) is not smaller than one share ($2). You can share more, or the decimal point is in the wrong place.
한 번에 # L씩 나누어요. ⇒ $1 L each time.
한 번에 # kg씩 나누어요. ⇒ $1 kg each time.
한 번에 # m씩 나누어요. ⇒ $1 m each time.
찰흙 # kg ⇒ Clay: $1 kg
보리차 # L ⇒ Barley tea: $1 L
식혜 # L ⇒ Rice punch: $1 L
쌀 # kg ⇒ Rice: $1 kg
모래 # kg ⇒ Sand: $1 kg
식혜 # L를 한 병에 # L까지 담을 수 있어요. ⇒ There are $1 L of rice punch. One bottle holds up to $2 L.
쌀 # kg을 한 봉지에 # kg까지 담을 수 있어요. ⇒ There are $1 kg of rice. One bag holds up to $2 kg.
모래 # kg을 한 자루에 # kg까지 담을 수 있어요. ⇒ There are $1 kg of sand. One sack holds up to $2 kg.
<b>모두</b> 담으려면 병이 적어도 몇 개 필요한가요? ⇒ What is the fewest bottles needed to hold <b>all</b> of it?
<b>모두</b> 담으려면 봉지가 적어도 몇 장 필요한가요? ⇒ What is the fewest bags needed to hold <b>all</b> of it?
<b>모두</b> 담으려면 자루가 적어도 몇 개 필요한가요? ⇒ What is the fewest sacks needed to hold <b>all</b> of it?
한 병에 # L까지 담아요. ⇒ Up to $1 L per bottle.
한 봉지에 # kg까지 담아요. ⇒ Up to $1 kg per bag.
한 자루에 # kg까지 담아요. ⇒ Up to $1 kg per sack.
#이고 # L가 남아요. 남은 것도 담아야 하므로 #(개) ⇒ $1, with $2 L left. The rest needs a container too, so $3.
#이고 # kg이 남아요. 남은 것도 담아야 하므로 #(개) ⇒ $1, with $2 kg left. The rest needs a container too, so $3.
#이고 # kg이 남아요. 남은 것도 담아야 하므로 #(장) ⇒ $1, with $2 kg left. The rest needs a bag too, so $3.
그만큼이면 남는 양을 담을 수 없어요. ⇒ That is not enough to hold what is left.
남는 양도 담아야 하니 하나가 더 필요해요. ⇒ The leftover needs a container too, so you need one more.
몫을 반올림하여 <b>소수 첫째 자리</b>까지 나타내 보세요. ⇒ Round the quotient to the nearest <b>tenth</b>.
몫을 반올림하여 <b>소수 둘째 자리</b>까지 나타내 보세요. ⇒ Round the quotient to the nearest <b>hundredth</b>.
몫을 소수 둘째 자리까지 구한 다음, 소수 둘째 자리 숫자가 #보다 작으면 버리고 #이거나 크면 올려요. ⇒ Find the quotient to the hundredths place. If the hundredths digit is less than $1, round down; if it is $2 or more, round up.
몫을 소수 셋째 자리까지 구한 다음, 소수 셋째 자리 숫자가 #보다 작으면 버리고 #이거나 크면 올려요. ⇒ Find the quotient to the thousandths place. If the thousandths digit is less than $1, round down; if it is $2 or more, round up.
반올림할 때 볼 숫자를 확인해 보세요. 소수 둘째 자리 숫자를 봐요. ⇒ Check which digit decides the rounding. Look at the hundredths digit.
반올림할 때 볼 숫자를 확인해 보세요. 소수 셋째 자리 숫자를 봐요. ⇒ Check which digit decides the rounding. Look at the thousandths digit.
소수 둘째 자리 숫자가 #이므로 버려서 # ⇒ The hundredths digit is $1, so round down: $2
소수 둘째 자리 숫자가 #이므로 올려서 # ⇒ The hundredths digit is $1, so round up: $2
소수 셋째 자리 숫자가 #이므로 버려서 # ⇒ The thousandths digit is $1, so round down: $2
소수 셋째 자리 숫자가 #이므로 올려서 # ⇒ The thousandths digit is $1, so round up: $2
소수 첫째 자리까지만 나타내요. ⇒ Write your answer to the tenths place only.
소수 둘째 자리까지만 나타내요. ⇒ Write your answer to the hundredths place only.
몫은 어느 눈금에 더 가까울까요? ⇒ Which mark is the quotient closer to?
더 가까운 쪽으로 반올림해요. ⇒ Round to the closer mark.
수직선 ⇒ Number line

물감을 섞어 같은 색을 만들며 비례식을 익혀요. ⇒ Mix paint to match colors and practice proportions.
간단한 비로 적기 ⇒ Simplify the ratio
가장 간단한 자연수의 비로 나타내기 ⇒ Writing a ratio in simplest whole numbers
같은 색 많이 만들기 ⇒ Make more of the same color
비례식의 성질로 # 구하기 ⇒ Using proportions to find $1
비에 맞게 나누기 ⇒ Share by a ratio
비례배분하기 ⇒ Dividing an amount in a given ratio
@ ⇒ $1
@과 @을 다음 비로 섞었어요. ⇒ $1 and $2 were mixed in this ratio.
가장 간단한 자연수의 비로 나타내 보세요. ⇒ Write it as a ratio in simplest whole numbers.
비의 전항과 후항에 #가 아닌 같은 수를 곱하거나 나누어도 비율은 같아요. ⇒ Multiplying or dividing both terms of a ratio by the same number (not $1) keeps it equal.
두 항을 최대공약수 #로 나누어요. ⇒ Divide both terms by their greatest common factor, $1.
두 항에 #를 곱하면 #이에요. ⇒ Multiply both terms by $1: $2.
두 항에 #를 곱하면 #, 다시 #로 나누면 #이에요. ⇒ Multiply both terms by $1 to get $2, then divide by $3 to get $4.
두 항에 분모의 최소공배수 #를 곱하고 나눌 수 있으면 더 나누어요. ⇒ Multiply both terms by the least common multiple of the denominators, $1. Then divide further if you can.
두 항에 #를 곱하고 나눌 수 있으면 더 나누어요. ⇒ Multiply both terms by $1. Then divide further if you can.
#이에요. ⇒ $1.
#이에요. 두 항에 #를 곱하고 나눌 수 있으면 더 나누어요. ⇒ $1. Multiply both terms by $2. Then divide further if you can.
비율은 같아요. 두 수를 더 나눌 수 있는지 살펴보세요. ⇒ The ratio is equal. Can you divide both numbers further?
비율은 같아요. 자연수의 비로 나타내 보세요. ⇒ The ratio is equal. Now write it with whole numbers.
전항과 후항의 순서가 바뀌었어요. ⇒ The two terms are in the wrong order.
섞은 색이 견본과 달라요. 두 항에 <b>같은 수</b>를 곱하거나 나누었는지 확인해 보세요. ⇒ Your color is different from the sample. Did you multiply or divide both terms by <b>the same number</b>?
견본은 @ # mL와 @ # mL를 섞었어요. ⇒ The sample was made with $2 mL of $1 and $4 mL of $3.
같은 색을 만들려면 @ # mL에 @을 몇 mL 섞어야 하나요? ⇒ To make the same color, how many mL of $3 go with $2 mL of $1?
비례식에서 <b>외항의 곱과 내항의 곱은 같아요.</b> 바깥쪽 두 수의 곱과 안쪽 두 수의 곱을 견주어 보세요. ⇒ In a proportion, <b>the product of the outer terms equals the product of the inner terms.</b> Compare the two products.
두 양에 같은 수를 <b>더하면</b> 색이 달라져요. 같은 수를 <b>곱해야</b> 비율이 같아요. ⇒ <b>Adding</b> the same number changes the color. <b>Multiply</b> both by the same number to keep the ratio.
섞어 보니 견본과 색이 달라요. 외항의 곱과 내항의 곱을 비교해 보세요. ⇒ Your color is different from the sample. Compare the products of the outer and inner terms.
전항과 후항이 서로 바뀌었어요. 어떤 색의 양을 구하는지 확인해 보세요. ⇒ The two terms are swapped. Check which color you need to find.
@과 @을 <b>#</b>로 섞어 물감 <b># mL</b>를 만들어요. ⇒ Mix $1 and $2 in the ratio <b>$3</b> to make <b>$4 mL</b> of paint.
두 색은 각각 몇 mL 필요한가요? ⇒ How many mL of each color do you need?
전체를 #(칸)로 나누어요. @은 전체의 #, @은 전체의 #이에요. ⇒ Split the whole into $1 parts. $2 is $3 of the whole and $4 is $5.
@: # (mL), @: # (mL) ⇒ $1: $2 (mL), $3: $4 (mL)
전체를 #칸으로 나누어야 해요. 한쪽 항으로만 나눈 것 같아요. ⇒ Split the whole into $1 parts. It looks like you divided by only one term.
두 색의 양이 서로 바뀌었어요. ⇒ The amounts of the two colors are swapped.
더하면 전체와 같지만 비가 #가 아니에요. ⇒ They add up to the whole, but the ratio is not $1.
두 양을 더하면 # mL예요. 전체 # mL와 같아야 해요. ⇒ Together they make $1 mL. They should make $2 mL.
@ # mL ⇒ $1 $2 mL
@ #칸 ⇒ $1: $2 part~
@ # : @ # ⇒ $1 $2 : $3 $4
전체 # mL ⇒ Total $1 mL
전체를 #칸으로 나눈 막대 ⇒ A bar split into $1 parts
견본 ⇒ Sample
내 답 ⇒ My answer
큰 통 ⇒ Big tub
견본 통과 큰 통 ⇒ The sample tub and the big tub
물감 통과 섞은 색 ⇒ Paint tubs and the mixed color
섞으면 이런 색이 돼요. ⇒ Mixed together, they make this color.

굴렁쇠를 굴리고 잔디밭을 재며 원주와 넓이를 익혀요. ⇒ Roll hoops and measure lawns to learn circumference and area.
얼마나 굴러갈까? ⇒ How far does it roll?
지름·반지름으로 원주와 굴러간 거리 구하기 ⇒ Finding circumference and distance from diameter or radius
굴렁쇠 크기 찾기 ⇒ Find the hoop size
원주로 지름·반지름 구하기 ⇒ Finding diameter or radius from circumference
잔디밭 넓이 ⇒ Area of the lawn
원의 넓이와 색칠한 부분의 넓이 구하기 ⇒ Finding areas of circles and shaded parts
지름이 # cm인 굴렁쇠를 <b>#바퀴</b> 굴렸어요. ⇒ A hoop with a diameter of $1 cm rolls <b>$2 full turn~</b>.
반지름이 # cm인 굴렁쇠를 <b>#바퀴</b> 굴렸어요. ⇒ A hoop with a radius of $1 cm rolls <b>$2 full turn~</b>.
굴러간 거리는 몇 cm인가요? ⇒ How many cm does it travel?
(원주율 #) ⇒ (Use $1 for π)
한 바퀴 굴러간 거리는 원주와 같아요. (원주) = (지름) × # ⇒ One full turn covers the circumference. Circumference = diameter × $1
한 바퀴 굴러간 거리는 원주와 같아요. (원주) = (지름) × #, 지름은 반지름의 #배예요. ⇒ One full turn covers the circumference. Circumference = diameter × $1, and the diameter is $2 times the radius.
원주는 # (cm) ⇒ Circumference: $1 (cm)
지름은 # (cm), 원주는 # (cm) ⇒ Diameter: $1 (cm), circumference: $2 (cm)
#바퀴는 # (cm) ⇒ $1 turns: $2 (cm)
한 바퀴 거리는 맞았어요. #바퀴 굴러간 거리를 구해요. ⇒ That is right for one turn. Now find the distance for $1 turns.
깃발에 닿으려면 더 가야 해요. 반지름이 아니라 <b>지름</b>에 #를 곱해요. ⇒ It needs to go farther to reach the flag. Multiply the <b>diameter</b>, not the radius, by $1.
너무 멀리 갔어요. 주어진 길이가 이미 지름이에요. ⇒ Too far. The length you were given is already the diameter.
원의 넓이를 구한 것 같아요. 굴러간 거리는 원주로 구해요. ⇒ It looks like you found the area. Use the circumference to find the distance.
굴렁쇠가 <b>#바퀴</b> 굴러 <b># cm</b>를 갔어요. ⇒ A hoop rolled <b>$1 full turn~</b> and went <b>$2 cm</b>.
굴렁쇠의 <b>지름</b>은 몇 cm인가요? ⇒ What is the <b>diameter</b> of the hoop in cm?
굴렁쇠의 <b>반지름</b>은 몇 cm인가요? ⇒ What is the <b>radius</b> of the hoop in cm?
(지름) = (원주) ÷ # ⇒ Diameter = circumference ÷ $1
(지름) = (원주) ÷ #, 반지름은 지름의 반이에요. ⇒ Diameter = circumference ÷ $1, and the radius is half the diameter.
먼저 한 바퀴 거리(원주)를 구해요. (지름) = (원주) ÷ # ⇒ First find the distance of one turn (the circumference). Diameter = circumference ÷ $1
먼저 한 바퀴 거리(원주)를 구해요. (지름) = (원주) ÷ #, 반지름은 지름의 반이에요. ⇒ First find the distance of one turn (the circumference). Diameter = circumference ÷ $1, and the radius is half the diameter.
한 바퀴는 # (cm) ⇒ One turn: $1 (cm)
지름은 # (cm) ⇒ Diameter: $1 (cm)
지름은 # (cm), 반지름은 # (cm) ⇒ Diameter: $1 (cm), radius: $2 (cm)
#바퀴 거리로 계산했어요. 먼저 한 바퀴 거리를 구해요. ⇒ You used the distance of $1 turns. Find the distance of one turn first.
반지름을 구했어요. 문제에서는 <b>지름</b>을 물었어요. ⇒ You found the radius. The problem asks for the <b>diameter</b>.
지름을 구했어요. 문제에서는 <b>반지름</b>을 물었어요. ⇒ You found the diameter. The problem asks for the <b>radius</b>.
그 크기로 #바퀴 굴리면 # cm를 가요. 깃발은 # cm에 있어요. ⇒ A hoop that size goes $2 cm in $1 turn~. The flag is at $3 cm.
#바퀴에 # cm ⇒ $1 turn~: $2 cm
지름이 # cm, #바퀴 ⇒ Diameter $1 cm, $2 turn~
반지름이 # cm, #바퀴 ⇒ Radius $1 cm, $2 turn~
지름 # cm, #바퀴 ⇒ Diameter $1 cm, $2 turn~
굴렁쇠가 굴러가는 길 ⇒ The path of the hoop
지름이 # m인 원 모양 잔디밭의 넓이는 몇 m²인가요? ⇒ A round lawn has a diameter of $1 m. What is its area in m²?
반지름이 # m인 원 모양 잔디밭의 넓이는 몇 m²인가요? ⇒ A round lawn has a radius of $1 m. What is its area in m²?
지름이 # m인 반원 모양 잔디밭의 넓이는 몇 m²인가요? ⇒ A half-circle lawn has a diameter of $1 m. What is its area in m²?
반지름이 # m인 원을 똑같이 넷으로 나눈 것 중 하나예요. 넓이는 몇 m²인가요? ⇒ This lawn is one quarter of a circle with a radius of $1 m. What is its area in m²?
반지름이 # m인 원 모양 잔디밭 가운데에 반지름이 # m인 연못이 있어요. ⇒ A round lawn with a radius of $1 m has a round pond with a radius of $2 m in the middle.
한 변이 # m인 정사각형 땅에 꼭 맞는 원 모양 연못이 있어요. ⇒ A round pond fits exactly inside a square plot with $1 m sides.
연못을 뺀 잔디밭의 넓이는 몇 m²인가요? ⇒ What is the area of the lawn without the pond, in m²?
연못을 뺀 잔디밭(색칠한 부분)의 넓이는 몇 m²인가요? ⇒ What is the area of the lawn (the shaded part) without the pond, in m²?
(원의 넓이) = (반지름) × (반지름) × # ⇒ Area of a circle = radius × radius × $1
(정사각형의 넓이) − (원의 넓이)로 구해요. 원의 반지름은 한 변의 반이에요. ⇒ Area of the square − area of the circle. The radius is half the side.
(큰 원의 넓이) − (작은 원의 넓이)로 구해요. ⇒ Area of the big circle − area of the small circle.
반원의 넓이는 원의 넓이의 반이에요. ⇒ A half circle has half the area of the circle.
원의 넓이를 #로 나누어요. ⇒ Divide the area of the circle by $1.
먼저 반지름을 구해요. ⇒ Find the radius first.
반지름은 # m, # (m²) ⇒ The radius is $1 m: $2 (m²)
원 전체의 넓이예요. 반원은 그 반이에요. ⇒ That is the area of the whole circle. The half circle is half of it.
원주를 구한 것 같아요. 넓이는 <b>반지름 × 반지름 × #</b>예요. ⇒ It looks like you found the circumference. Area is <b>radius × radius × $1</b>.
지름을 두 번 곱한 것 같아요. <b>반지름</b>을 두 번 곱해요. ⇒ It looks like you multiplied the diameter twice. Multiply the <b>radius</b> twice.
잔디밭의 넓이는 <b># m²</b>예요. ⇒ The area of the lawn is <b>$1 m²</b>.
잔디밭 그림 ⇒ Picture of the lawn
연못 ⇒ Pond
지름 ⇒ Diameter
반지름 ⇒ Radius
지름 # m ⇒ Diameter $1 m

도형을 돌리고 펼치며 원기둥, 원뿔, 구를 익혀요. ⇒ Spin and unfold shapes to learn cylinders, cones and spheres.
돌리면 무엇이 될까? ⇒ What does it become?
평면도형을 돌려 만든 입체도형의 구성 요소 ⇒ Solids made by spinning flat shapes, and their parts
전개도 맞추기 ⇒ Fit the net
조건에 맞는 전시품 ⇒ Match the description
원기둥·원뿔·구의 공통점과 차이점 ⇒ How cylinders, cones and spheres are alike and different
직사각형을 점선을 축으로 한 바퀴 돌리면 ⇒ Spin the rectangle once around the dotted line.
직각삼각형을 점선을 축으로 한 바퀴 돌리면 ⇒ Spin the right triangle once around the dotted line.
반원을 점선을 축으로 한 바퀴 돌리면 ⇒ Spin the half circle once around the dotted line.
어떤 입체도형이 될까요? ⇒ Which solid does it make?
직사각형을 점선을 축으로 한 바퀴 돌리면 어떤 입체도형이 될까요? ⇒ Spin the rectangle once around the dotted line. Which solid does it make?
직각삼각형을 점선을 축으로 한 바퀴 돌리면 어떤 입체도형이 될까요? ⇒ Spin the right triangle once around the dotted line. Which solid does it make?
반원을 점선을 축으로 한 바퀴 돌리면 어떤 입체도형이 될까요? ⇒ Spin the half circle once around the dotted line. Which solid does it make?
직사각형을 점선을 축으로 한 바퀴 돌려 원기둥을 만들어요. ⇒ A rectangle spins once around the dotted line to make a cylinder.
직각삼각형을 점선을 축으로 한 바퀴 돌려 원뿔을 만들어요. ⇒ A right triangle spins once around the dotted line to make a cone.
반원을 점선을 축으로 한 바퀴 돌려 구를 만들어요. ⇒ A half circle spins once around the dotted line to make a sphere.
원기둥의 <b>높이</b>는 몇 cm인가요? ⇒ What is the <b>height</b> of the cylinder in cm?
원기둥의 <b>밑면의 지름</b>은 몇 cm인가요? ⇒ What is the <b>diameter of the base</b> of the cylinder in cm?
원뿔의 <b>높이</b>는 몇 cm인가요? ⇒ What is the <b>height</b> of the cone in cm?
원뿔의 <b>밑면의 지름</b>은 몇 cm인가요? ⇒ What is the <b>diameter of the base</b> of the cone in cm?
원뿔의 <b>모선의 길이</b>는 몇 cm인가요? ⇒ What is the <b>slant height</b> of the cone in cm?
구의 <b>반지름</b>은 몇 cm인가요? ⇒ What is the <b>radius</b> of the sphere in cm?
구의 <b>지름</b>은 몇 cm인가요? ⇒ What is the <b>diameter</b> of the sphere in cm?
종이를 막대에 붙여 빙글빙글 돌리는 모습을 떠올려 보세요. ⇒ Imagine a paper shape taped to a stick and spinning around.
원기둥은 직사각형을 돌려 만들어요. ⇒ A cylinder is made by spinning a rectangle.
원뿔은 직각삼각형을 돌려 만들어요. ⇒ A cone is made by spinning a right triangle.
구는 반원을 돌려 만들어요. ⇒ A sphere is made by spinning a half circle.
직사각형을 돌리면 원기둥이 돼요. ⇒ Spinning a rectangle makes a cylinder.
직각삼각형을 돌리면 원뿔이 돼요. ⇒ Spinning a right triangle makes a cone.
반원을 돌리면 구가 돼요. ⇒ Spinning a half circle makes a sphere.
직각삼각형을 직각을 낀 변을 축으로 돌리면 원뿔이 돼요. ⇒ Spinning a right triangle around a side next to the right angle makes a cone.
반원을 지름을 축으로 돌리면 구가 돼요. ⇒ Spinning a half circle around its diameter makes a sphere.
축에서 바깥까지의 길이가 밑면의 <b>반지름</b>이 돼요. ⇒ The distance from the axis to the edge becomes the <b>radius</b> of the base.
높이는 축과 나란하고 밑면에 수직인 길이예요. ⇒ The height runs along the axis, at a right angle to the base.
모선은 원뿔의 꼭짓점과 밑면의 둘레를 이은 비스듬한 선분이에요. ⇒ The slant height is the slanted line from the tip of the cone to the edge of the base.
모선은 원뿔의 꼭짓점과 밑면의 둘레를 이은 선분이에요. ⇒ The slant height is the line from the tip of the cone to the edge of the base.
반원의 지름이 구의 지름이 돼요. ⇒ The diameter of the half circle becomes the diameter of the sphere.
축 위에 놓인 변의 길이가 높이예요. # cm ⇒ The side on the axis is the height: $1 cm
비스듬한 변이 모선이 돼요. # cm ⇒ The slanted side becomes the slant height: $1 cm
밑면의 반지름이 # cm이므로 지름은 # (cm) ⇒ The radius of the base is $1 cm, so the diameter is $2 (cm)
반원의 지름 # cm의 반이므로 # cm ⇒ Half of the half circle's diameter, $1 cm, is $2 cm
그 길이는 <b>높이</b>예요. 모선은 비스듬한 선분이에요. ⇒ That is the <b>height</b>. The slant height is the slanted line.
그 길이는 <b>지름</b>이에요. ⇒ That is the <b>diameter</b>.
그 길이는 밑면의 <b>반지름</b>이에요. 지름은 그 #배예요. ⇒ That is the <b>radius</b> of the base. The diameter is $1 times as long.
비스듬한 길이는 <b>모선</b>이에요. 높이는 밑면에 수직이에요. ⇒ The slanted length is the <b>slant height</b>. The height is at a right angle to the base.
점선이 회전축이에요. ⇒ The dotted line is the axis.
돌리기 전 평면도형 ⇒ The flat shape before spinning
돌려 만든 입체도형 ⇒ The solid it makes
원기둥 ⇒ Cylinder
원뿔 ⇒ Cone
구 ⇒ Sphere
원기둥 모형 ⇒ Cylinder model
원뿔 모형 ⇒ Cone model
구 모형 ⇒ Sphere model
밑면의 반지름이 <b># cm</b>, 높이가 <b># cm</b>인 원기둥의 전개도를 그려요. ⇒ Draw the net of a cylinder with a base radius of <b>$1 cm</b> and a height of <b>$2 cm</b>.
옆면의 가로와 세로는 몇 cm인가요? ⇒ What are the width and height of the side surface in cm?
원기둥의 전개도에서 옆면의 가로가 <b># cm</b>예요. ⇒ In the net of a cylinder, the side surface is <b>$1 cm</b> wide.
밑면의 <b>반지름</b>은 몇 cm인가요? ⇒ What is the <b>radius</b> of the base in cm?
밑면의 <b>지름</b>은 몇 cm인가요? ⇒ What is the <b>diameter</b> of the base in cm?
옆면을 말면 가로가 밑면의 둘레를 한 바퀴 감싸요. 세로는 원기둥의 높이예요. ⇒ Roll up the side surface: its width wraps once around the base, and its height is the height of the cylinder.
옆면의 가로는 밑면의 둘레와 같아요. (지름) = (둘레) ÷ # ⇒ The width of the side surface equals the circumference of the base. Diameter = circumference ÷ $1
가로는 밑면의 둘레 # (cm), 세로는 높이 # cm예요. ⇒ The width is the circumference of the base, $1 (cm). The height is $2 cm.
# (cm)가 지름이에요. ⇒ $1 (cm) is the diameter.
# (cm)가 지름이에요. 반지름은 # cm예요. ⇒ $1 (cm) is the diameter. The radius is $2 cm.
가로와 세로가 바뀌었어요. 밑면과 맞닿는 쪽이 가로예요. ⇒ Width and height are swapped. The edge that touches the base is the width.
밑면을 반만 감싸요. 반지름이 아니라 <b>지름</b>에 #를 곱해요. ⇒ It wraps only half the base. Multiply the <b>diameter</b>, not the radius, by $1.
밑면의 넓이를 구한 것 같아요. 가로는 밑면의 <b>둘레</b>예요. ⇒ It looks like you found the area of the base. The width is its <b>circumference</b>.
옆면이 밑면을 다 감싸지 못하고 틈이 생겨요. ⇒ The side surface does not reach all the way around. There is a gap.
옆면이 밑면을 감싸고도 남아 겹쳐요. ⇒ The side surface is too wide and overlaps.
세로는 원기둥의 <b>높이</b>와 같아요. ⇒ The height of the side surface equals the <b>height</b> of the cylinder.
반지름을 구했어요. 문제를 다시 읽어 보세요. ⇒ You found the radius. Read the problem again.
지름을 구했어요. 문제를 다시 읽어 보세요. ⇒ You found the diameter. Read the problem again.
빨간 선은 밑면의 둘레예요. 옆면의 가로와 견주어 보세요. ⇒ The red line is the circumference of the base. Compare it with the width of the side surface.
빨간 선(밑면의 둘레)과 가로가 딱 맞아요. ⇒ The red line (the circumference of the base) matches the width exactly.
원기둥의 전개도 ⇒ Net of a cylinder
밑면의 반지름 # cm, 높이 # cm인 원기둥 ⇒ Cylinder: base radius $1 cm, height $2 cm
가로 ⇒ Width
세로 ⇒ Height
가로 # cm ⇒ Width $1 cm
다음 설명에 맞는 도형을 <b>모두</b> 골라 보세요. ⇒ Choose <b>all</b> the solids that match.
하나일 수도, 둘이나 셋일 수도 있어요. 도형을 끌어서 돌려 보며 하나씩 따져 보세요. ⇒ There may be one, two or three. Drag the solids to turn them and check each one.
도형 이름을 눌러 골라 보세요. ⇒ Tap the name of a solid to choose it.
도형을 끌면 돌려 볼 수 있어요. ⇒ Drag a solid to turn it.
더 고를 도형이 있어요. ⇒ There is another solid to choose.
원기둥은 이 설명에 맞지 않아요. ⇒ The cylinder does not match.
원뿔은 이 설명에 맞지 않아요. ⇒ The cone does not match.
구는 이 설명에 맞지 않아요. ⇒ The sphere does not match.
굽은 면이 있어요. ⇒ It has a curved surface.
평평한 면이 있어요. ⇒ It has a flat surface.
두 밑면이 서로 평행하고 합동이에요. ⇒ It has two parallel, congruent bases.
모선이 있어요. ⇒ It has a slant height.
밑면의 모양이 원이에요. ⇒ Its base is a circle.
밑면이 #개예요. ⇒ It has exactly $1 base~.
반원을 돌려 만들 수 있어요. ⇒ It can be made by spinning a half circle.
직각삼각형을 돌려 만들 수 있어요. ⇒ It can be made by spinning a right triangle.
직사각형을 돌려 만들 수 있어요. ⇒ It can be made by spinning a rectangle.
어느 방향에서 보아도 원이에요. ⇒ It looks like a circle from every direction.
위에서 본 모양이 원이에요. ⇒ It looks like a circle from above.
구는 어느 방향에서 보아도 원이에요. ⇒ A sphere looks like a circle from every direction.
원기둥, 원뿔, 구는 모두 위에서 보면 원이에요. ⇒ Cylinders, cones and spheres all look like circles from above.
원기둥과 원뿔은 옆면이, 구는 전체가 굽은 면이에요. ⇒ Cylinders and cones have a curved side; a sphere is curved all over.
원기둥과 원뿔의 밑면은 원이에요. 구에는 밑면이 없어요. ⇒ The bases of cylinders and cones are circles. A sphere has no base.
원기둥과 원뿔의 밑면은 평평한 면이에요. ⇒ The bases of cylinders and cones are flat.
원기둥은 밑면이 #개, 원뿔은 #개예요. ⇒ A cylinder has $1 bases and a cone has $2.
원기둥의 두 밑면은 평행하고 합동이에요. ⇒ The two bases of a cylinder are parallel and congruent.
또는 # ⇒ or $1
밑면이 있어요. ⇒ It has a base.
원뿔의 밑면은 #개예요. ⇒ A cone has $1 base~.
구에는 밑면이 없어요. ⇒ A sphere has no base.
꼭짓점이 있어요. ⇒ It has a tip (vertex).
뾰족한 꼭짓점은 원뿔에만 있어요. ⇒ Only the cone has a pointed tip.
앞에서 본 모양이 직사각형이에요. ⇒ It looks like a rectangle from the front.
똑바로 세운 원기둥을 앞에서 보면 직사각형이에요. ⇒ An upright cylinder looks like a rectangle from the front.
앞에서 본 모양이 삼각형이에요. ⇒ It looks like a triangle from the front.
원뿔을 앞에서 보면 삼각형이에요. ⇒ A cone looks like a triangle from the front.
중심에서 겉면까지의 거리가 모두 같아요. ⇒ Every point on its surface is the same distance from the center.
구의 중심에서 겉면까지의 거리는 모두 반지름으로 같아요. ⇒ In a sphere, the distance from the center to the surface is always the radius.
평평한 면이 하나도 없어요. ⇒ It has no flat surface.
구는 굽은 면으로만 둘러싸여 있어요. ⇒ A sphere has only a curved surface.
직사각형을 한 변을 축으로 돌려 만들 수 있어요. ⇒ It can be made by spinning a rectangle around one side.
가로는 맞았어요. 세로는 원기둥의 높이예요. ⇒ The width is right. The height is the height of the cylinder.
앞은 맞았어요. 옆에서 본 모양의 왼쪽과 오른쪽이 바뀌었어요. 옆에서 보면 앞줄이 왼쪽이에요. ⇒ The front view is right. The side view is flipped left to right. From the side, the front row is on the left.
남는 양의 소수점 위치를 확인해 보세요. 나누어지는 수의 소수점과 같은 자리에 찍어요. ⇒ Check the decimal point in the amount left. Line it up with the decimal point of the dividend.
더하면 전체가 되지만, 더 나눌 수 있거나 너무 많이 나누었어요. ⇒ It adds up to the whole, but you can share more or you shared too much.
굴렁쇠가 깃발까지 가지 못했어요. ⇒ The hoop did not reach the flag.
굴렁쇠가 깃발을 지나쳤어요. ⇒ The hoop rolled past the flag.
굴렁쇠가 깃발에 딱 멈췄어요. ⇒ The hoop stopped right at the flag.
연못의 넓이예요. 정사각형에서 빼 주세요. ⇒ That is the area of the pond. Subtract it from the square.
반지름끼리 빼면 안 돼요. 두 원의 넓이를 각각 구해서 빼요. ⇒ Do not subtract the radii. Find both circle areas, then subtract.
완성! 끌어서 돌려 볼 수 있어요. ⇒ Done! Drag it to turn it.
검산해 보세요. #가 # kg이 되어야 해요. ⇒ Check your answer. $1 should equal $2 kg.
`;
