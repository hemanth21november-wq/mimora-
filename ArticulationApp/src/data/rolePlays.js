export const ROLE_PLAYS = [
    {
        id: 'interview',
        title: 'Job interview',
        partner: 'Interviewer',
        setting: 'You are meeting a hiring manager for the first time.',
        turns: [
            {
                line: 'Thanks for coming in. Could you tell me about yourself?',
                replies: [
                    { text: 'I studied commerce, and I have spent two years helping customers solve billing problems.', strong: true, note: 'Specific and relevant. It gives the interviewer something to ask about.' },
                    { text: 'Myself Ravi, and everything is in my resume.', strong: false, note: 'Say “I am Ravi” instead of “Myself Ravi”, then add one relevant fact.' },
                ],
            },
            {
                line: 'What would you say is your main strength?',
                replies: [
                    { text: 'I am hardworking, honest, punctual and a good person.', strong: false, note: 'A list is hard to believe. Choose one strength and prove it.' },
                    { text: 'I stay calm under pressure. Last month I handled forty calls during an outage.', strong: true, note: 'One strength with one piece of evidence is easy to remember.' },
                ],
            },
            {
                line: 'Do you have any questions for me?',
                replies: [
                    { text: 'What would success look like in the first three months?', strong: true, note: 'This shows you are already thinking about the work.' },
                    { text: 'No, nothing.', strong: false, note: 'Always prepare one question. It shows interest.' },
                ],
            },
        ],
        closing: 'Thank you. We will be in touch this week.',
    },
    {
        id: 'meeting',
        title: 'Team meeting',
        partner: 'Team lead',
        setting: 'Your project is two days late and the team wants an update.',
        turns: [
            {
                line: 'Can you give us a quick update on the report?',
                replies: [
                    { text: 'It is almost done, just some small things.', strong: false, note: '“Almost” is vague. Say what is left and when it will be ready.' },
                    { text: 'The draft is complete. I need two more days to check the figures.', strong: true, note: 'Status first, then what you need. Clear and concise.' },
                ],
            },
            {
                line: 'I think we should skip the checks to save time.',
                replies: [
                    { text: 'I see the time pressure. My concern is that one wrong figure could cost us more.', strong: true, note: 'You acknowledged the point before you disagreed.' },
                    { text: 'No, that is wrong.', strong: false, note: 'Try “I see it differently because…” to disagree politely.' },
                ],
            },
            {
                line: 'Fair point. What do you suggest?',
                replies: [
                    { text: 'Whatever you think is best.', strong: false, note: 'You were invited to lead. Offer one clear suggestion.' },
                    { text: 'Could Priya check half of it with me? Then we can finish tomorrow.', strong: true, note: 'A concrete request with a clear benefit.' },
                ],
            },
        ],
        closing: 'Good plan. Let us do that.',
    },
    {
        id: 'daily',
        title: 'At the clinic',
        partner: 'Receptionist',
        setting: 'You need to book an appointment for today.',
        turns: [
            {
                line: 'Good morning. How can I help you?',
                replies: [
                    { text: 'Good morning. I would like to see a doctor today, please.', strong: true, note: '“I would like to” is polite and natural.' },
                    { text: 'I want doctor.', strong: false, note: 'Add “to see a” and “please”: “I want to see a doctor, please.”' },
                ],
            },
            {
                line: 'The next opening is at four. Does that work?',
                replies: [
                    { text: 'Four is difficult for me. Do you have anything earlier?', strong: true, note: 'You explained the problem and asked an open question.' },
                    { text: 'Not possible.', strong: false, note: 'This can sound abrupt. Add a reason or ask for another time.' },
                ],
            },
            {
                line: 'I can fit you in at noon. May I have your name?',
                replies: [
                    { text: 'Write Anita.', strong: false, note: 'An instruction can sound rude here. Try “It is Anita, A-N-I-T-A.”' },
                    { text: 'Noon is perfect, thank you. It is Anita Rao.', strong: true, note: 'You confirmed the time, thanked them and answered.' },
                ],
            },
        ],
        closing: 'You are booked for noon. See you then.',
    },
];
