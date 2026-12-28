#!/usr/bin/env bash
# One full journey against the live API, with a PASS/FAIL line per step.
# Captain signs up → packages → trainee subscribes → captain approves →
# program → workout done → meal plan → adherence → booking → chat →
# measurement → review → notifications.
set -u
API="https://sportak-api-kappa.vercel.app"
PW="Str0ngPass!23"
STAMP=$(date +%s)
PASS=0; FAIL=0

ok()   { PASS=$((PASS+1)); printf 'PASS  %s\n' "$1"; }
bad()  { FAIL=$((FAIL+1)); printf 'FAIL  %s -- %s\n' "$1" "$2"; }
step() { printf '\n--- %s\n' "$1"; }

reg() { curl -s -X POST "$API/api/auth/register" -H 'content-type: application/json' \
  -d "{\"role\":\"$1\",\"name\":\"$2\",\"phone\":\"$3\",\"password\":\"$PW\"}"; }

step "1. sign up"
CR=$(reg captain "Journey Coach $STAMP" "+2015${STAMP: -8}1")
TR=$(reg trainee "Journey Trainee $STAMP" "+2015${STAMP: -8}2")
CTOK=$(echo "$CR" | jq -r '.tokens.accessToken // empty')
TTOK=$(echo "$TR" | jq -r '.tokens.accessToken // empty')
[ -n "$CTOK" ] && ok "captain registered" || bad "captain registered" "$(echo "$CR" | head -c 160)"
[ -n "$TTOK" ] && ok "trainee registered" || bad "trainee registered" "$(echo "$TR" | head -c 160)"
CID=$(curl -s "$API/api/me" -H "authorization: Bearer $CTOK" | jq -r '.user.id')
TID=$(curl -s "$API/api/me" -H "authorization: Bearer $TTOK" | jq -r '.user.id')
echo "captain $CID / trainee $TID"

step "2. captain publishes a package and a payment method"
PID=$(curl -s -X POST "$API/api/plans" -H "authorization: Bearer $CTOK" -H 'content-type: application/json' \
  -d '{"name":"Journey Plan","price":750,"period":"monthly","features":["weekly follow-up"]}' | jq -r '.plan.id')
[ -n "$PID" ] && [ "$PID" != "null" ] && ok "package created" || bad "package created" "no id"
curl -s -X PUT "$API/api/captains/me/payment-methods" -H "authorization: Bearer $CTOK" -H 'content-type: application/json' \
  -d '{"methods":[{"method":"vodafone_cash","accountNumber":"01098765432"}]}' >/dev/null

step "3. trainee subscribes, captain approves"
SID=$(curl -s -X POST "$API/api/subscriptions" -H "authorization: Bearer $TTOK" -H 'content-type: application/json' \
  -d "{\"planId\":\"$PID\",\"paymentMethod\":\"vodafone_cash\",\"reference\":\"J-$STAMP\"}" | jq -r '.subscription.id')
[ -n "$SID" ] && [ "$SID" != "null" ] && ok "subscription requested" || bad "subscription requested" "no id"
ST=$(curl -s -X POST "$API/api/subscriptions/$SID/approve" -H "authorization: Bearer $CTOK" | jq -r '.subscription.status // empty')
[ "$ST" = "active" ] && ok "subscription active after approval" || bad "subscription active" "$ST"
VM=$(curl -s "$API/api/captains/$CID/payment-methods?planId=$PID" -H "authorization: Bearer $TTOK" | jq -r '.methods[0].method // empty')
[ "$VM" = "vodafone_cash" ] && ok "payment method visible to the subscribed trainee" || bad "payment method visible" "$VM"

step "4. captain builds a program with one day and one exercise"
EX=$(curl -s "$API/api/exercises?limit=1" | jq -r '.exercises[0].id // empty')
PROG=$(curl -s -X POST "$API/api/programs" -H "authorization: Bearer $CTOK" -H 'content-type: application/json' \
  -d "{\"name\":\"Journey Program\",\"traineeId\":\"$TID\",\"days\":[{\"name\":\"Day 1\",\"dayKey\":\"day-1\"}]}")
PRID=$(echo "$PROG" | jq -r '.program.id // empty')
DAYID=$(echo "$PROG" | jq -r '.program.days[0].id // empty')
[ -n "$PRID" ] && ok "program created with a day" || bad "program created" "$(echo "$PROG" | head -c 160)"
if [ -n "$EX" ] && [ -n "$DAYID" ]; then
  PEX=$(curl -s -X POST "$API/api/workout-days/$DAYID/exercises" -H "authorization: Bearer $CTOK" -H 'content-type: application/json' \
    -d "{\"exerciseId\":\"$EX\",\"sets\":\"3\",\"reps\":10,\"restSeconds\":60}")
  EXID=$(echo "$PEX" | jq -r '.exercise.id // empty')
  [ -n "$EXID" ] && ok "exercise added to the day" || bad "exercise added" "$(echo "$PEX" | head -c 160)"
else
  bad "exercise added" "no exercise in the library or no day id"
fi

step "5. trainee sees the program and marks the exercise done"
TP=$(curl -s "$API/api/programs" -H "authorization: Bearer $TTOK" | jq -r --arg id "$PRID" '.programs[]? | select(.id==$id) | .id')
[ "$TP" = "$PRID" ] && ok "trainee sees the program" || bad "trainee sees the program" "not in the list"
if [ -n "${EXID:-}" ]; then
  DN=$(curl -s -X PATCH "$API/api/program-exercises/$EXID" -H "authorization: Bearer $TTOK" -H 'content-type: application/json' \
    -d '{"completed":true}' | jq -r '.exercise.completed')
  [ "$DN" = "true" ] && ok "exercise marked done by the trainee" || bad "exercise marked done" "$DN"
fi

step "6. meal plan and adherence"
MP=$(curl -s -X POST "$API/api/meal-plans" -H "authorization: Bearer $CTOK" -H 'content-type: application/json' \
  -d "{\"traineeId\":\"$TID\",\"title\":\"Journey plan\",\"meals\":[{\"name\":\"Breakfast\",\"timeLabel\":\"8:00\",\"items\":[{\"name\":\"Oats\",\"quantity\":\"80g\"}]},{\"name\":\"Lunch\",\"timeLabel\":\"14:00\",\"items\":[]}]}")
MPID=$(echo "$MP" | jq -r '.plan.id // empty'); M1=$(echo "$MP" | jq -r '.plan.meals[0].id // empty')
[ -n "$MPID" ] && [ "$MPID" != "null" ] && ok "meal plan created with two meals" || bad "meal plan created" "$(echo "$MP" | head -c 160)"
AD=$(curl -s -X POST "$API/api/meal-plans/$MPID/adherence" -H "authorization: Bearer $TTOK" -H 'content-type: application/json' \
  -d "{\"mealId\":\"$M1\",\"status\":\"done\"}" | jq -r '.plan.adherence[0].status // empty')
[ "$AD" = "done" ] && ok "trainee marked a meal eaten" || bad "meal marked eaten" "$AD"
curl -s -X POST "$API/api/meal-plans/$MPID/meals" -H "authorization: Bearer $CTOK" -H 'content-type: application/json' -d '{"name":"Dinner","timeLabel":"21:00"}' >/dev/null
AFTER=$(curl -s "$API/api/meal-plans/$MPID" -H "authorization: Bearer $TTOK" | jq -c '{meals:(.plan.meals|length), adherence:(.plan.adherence|length)}')
[ "$AFTER" = '{"meals":3,"adherence":1}' ] && ok "captain edit keeps the eaten record straight ($AFTER)" || bad "adherence after captain edit" "$AFTER"

step "7. booking"
TODAY=$(date +%w)
curl -s -X PUT "$API/api/captains/me/availability" -H "authorization: Bearer $CTOK" -H 'content-type: application/json' \
  -d "{\"weekly\":[{\"weekday\":$TODAY,\"startTime\":\"18:00\",\"endTime\":\"21:00\"}]}" >/dev/null
SLOT=$(curl -s "$API/api/captains/$CID/availability" -H "authorization: Bearer $TTOK" | jq -r '.slots[0] // empty')
[ -n "$SLOT" ] && ok "trainee sees a free slot" || bad "free slot" "none"
BK=$(curl -s -X POST "$API/api/bookings" -H "authorization: Bearer $TTOK" -H 'content-type: application/json' -d "{\"captainId\":\"$CID\",\"startsAt\":\"$SLOT\"}")
BKID=$(echo "$BK" | jq -r '.session.id // empty'); BKST=$(echo "$BK" | jq -r '.session.status // empty')
[ "$BKST" = "pending" ] && ok "booking created as pending" || bad "booking created" "$(echo "$BK" | head -c 160)"
CF=$(curl -s -X POST "$API/api/bookings/$BKID/confirm" -H "authorization: Bearer $CTOK" | jq -r '.session.status // empty')
[ "$CF" = "confirmed" ] && ok "captain confirmed the booking" || bad "booking confirmed" "$CF"

step "8. chat"
CONV=$(curl -s -X POST "$API/api/conversations" -H "authorization: Bearer $TTOK" -H 'content-type: application/json' -d "{\"userId\":\"$CID\"}" | jq -r '.conversationId // empty')
MSG=$(curl -s -X POST "$API/api/conversations/$CONV/messages" -H "authorization: Bearer $TTOK" -H 'content-type: application/json' -d '{"text":"journey hello"}' | jq -r '.message.id // empty')
[ -n "$MSG" ] && ok "trainee sent a message" || bad "message sent" "no id"
SEEN=$(curl -s "$API/api/conversations/$CONV/messages" -H "authorization: Bearer $CTOK" | jq -r '[.messages[].text] | index("journey hello") // empty')
[ "$SEEN" = "0" ] && ok "captain reads the message" || bad "captain reads the message" "$SEEN"

step "9. measurement"
MS=$(curl -s -X POST "$API/api/progress" -H "authorization: Bearer $TTOK" -H 'content-type: application/json' -d '{"weight":81.5,"waist":88}' | jq -r '.measurement.id // empty')
[ -n "$MS" ] && ok "trainee logged a measurement" || bad "measurement logged" "no id"
CS=$(curl -s "$API/api/progress?traineeId=$TID" -H "authorization: Bearer $CTOK" | jq -r '.measurements[0].weight // empty')
[ "$CS" = "81.5" ] && ok "captain sees the trainee's measurement" || bad "captain sees the measurement" "$CS"

step "10. review"
RV=$(curl -s -X POST "$API/api/reviews" -H "authorization: Bearer $TTOK" -H 'content-type: application/json' \
  -d "{\"captainId\":\"$CID\",\"rating\":5,\"comment\":\"journey review\"}" | jq -r '.review.id // empty')
[ -n "$RV" ] && ok "trainee reviewed the captain" || bad "review created" "no id"
CRV=$(curl -s "$API/api/reviews?captainId=$CID" | jq -r '.reviews | length')
[ "$CRV" = "1" ] && ok "review counted on the captain" || bad "review counted" "$CRV"

step "11. notifications reached both sides"
CN=$(curl -s "$API/api/notifications" -H "authorization: Bearer $CTOK" | jq -r '.notifications | length')
TN=$(curl -s "$API/api/notifications" -H "authorization: Bearer $TTOK" | jq -r '.notifications | length')
[ "${CN:-0}" -gt 0 ] && ok "captain has $CN notifications" || bad "captain notifications" "$CN"
[ "${TN:-0}" -gt 0 ] && ok "trainee has $TN notifications" || bad "trainee notifications" "$TN"

printf '\n%d passed, %d failed\n' "$PASS" "$FAIL"
[ "$FAIL" -eq 0 ]
