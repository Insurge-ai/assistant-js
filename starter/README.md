# City Lab, bare

A small lab app with five screens, three people who can sign in, and nothing of Insurge in it.
Everything it saves stays in your browser. It is for practice: add the Insurge assistant to it,
following the guide at https://docs.insurgeai.com/docs/developers/assistant, before your own app.

```bash
python3 -m http.server 4120      # in this folder, then open http://localhost:4120
```

Or `npx serve -l 4120`. You need an Insurge workspace with the in-app assistant switched on, and
your agent has to list `http://localhost:4120` as a site (the agent's Install tab, On your site),
or the tag does nothing here.

## What the app gives you

Everything is plain JavaScript on `window`, the way your own app's functions would be:

| | |
|---|---|
| `lab.tests()`, `lab.patients()`, `lab.doctors()`, `lab.details()` | what the lab has now |
| `lab.addTest({ name, sample, price })` | adds a test (sample: Blood, Urine or Swab) |
| `lab.setPrice(name, price)` | changes a test's price |
| `lab.addDoctor(name)` | adds a referring doctor |
| `lab.setDetails({ name, city, phone })` | the lab's details on its reports |
| `lab.fillRegistration({ phone, first, last, age, gender, doctor })` | fills in New Registration, saves nothing |
| `labRole.title`, `labRole.person`, `labRole.modules`, `labRole.may(name)` | who is signed in, and what they may do |
| `window.labSignOut` | set it to a function: it is called when someone else signs in |
| `labReset()` | back to the sample data |

Every save takes a moment and returns a promise, like a server would. Each throws, in words a
person can read, when the signed-in role may not do it.

The screens are `#/home` (New Registration), `#/patients`, `#/tests` (Test Master, with an Add
Test window: `#test`, `#tname`, `#tsample`, `#tprice`, `#testSave`), `#/doctors` (an Add Doctor
window: `#doc`, `#dname`, `#docSave`) and `#/lab` (`#lname`, `#lcity`, `#lphone`, `#saveLab`).

"Signed in as" at the top switches between the owner, the front desk and a technician. `?as=desk`
in the address starts as one.

## Made-up data only

No real patients, people or phone numbers, here or in a workspace you test with.

## Licence

MIT (`LICENSE`). Copyright 2026 Insurge AI.
