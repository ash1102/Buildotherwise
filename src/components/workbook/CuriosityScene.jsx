import React, { useEffect, useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { useSyncStatus } from "@/lib/accountSync";
import { getProgressUserId } from "@/lib/progressScope";
import { useStore, readStore, writeStore } from "@/lib/store";
import { useAnswers } from "@/lib/workbook";
import { supabase, USE_SUPABASE } from "@/api/supabaseCompat";
import { MessageCircle } from "lucide-react";
import PerspectiveExperience from "./PerspectiveExperience";
import {NatureClue,SoundClue,OwnClue,InspectArtifact,ARTIFACT_IDS} from "./InspectableExperiences";
import { createDiscoveryConfirmed, listAllDiscoveryRecords, updateDiscoveryConfirmed } from "@/lib/discoveries";

export const SCENES = {
  "repair": {
    "scene": "A drawer keeps sticking even after someone has emptied it. The owner is ready to replace it.",
    "instincts": [
      "Check where it catches",
      "Look at how the runners fit together",
      "Ask the owner when it started"
    ],
    "reflectionNote": "",
    "reflectionNotes": [
      "A shiny scrape appears on only one side of the drawer, halfway back.",
      "One runner is slightly lower than the other, although both look intact.",
      "The owner remembers it started immediately after they moved the cabinet."
    ]
  },
  "design": {
    "scene": "A notice for a neighborhood event is full of useful information, but people keep missing the date. You can change one thing.",
    "instincts": [
      "Make the date stand out",
      "Watch someone read it first",
      "Ask what the organizer most wants people to know"
    ],
    "reflectionNote": "",
    "reflectionNotes": [
      "People notice the date now, but two still mistake the event for a weekly meeting.",
      "A reader looks at the colorful photo first and never reaches the date.",
      "The organizer says the most important thing is that people know admission is free."
    ]
  },
  "community": {
    "scene": "On a normal errand, you pass a small unmarked building with a line of twenty people wrapped around the corner waiting for the doors to open.",
    "instincts": [
      "Ask someone near the back of the line what they're waiting for",
      "Scan the building, the crowd, and small details to guess what it is",
      "Look up the address on your phone once you're down the block"
    ],
    "reflectionNote": "",
    "reflectionNotes": [
      "They laugh and say they're not totally sure either—a friend texted them the address ten minutes ago.",
      "Several people are carrying canvas totes, and there's a faint smell of warm bread coming from a side vent.",
      "The address still shows up online as a vacant print shop that closed two years ago."
    ]
  },
  "nature": {
    "scene": "You notice two plants growing beside each other, but one looks very different. You have a moment to look closer.",
    "instincts": [
      "Compare their leaves",
      "Look for differences in light or water",
      "Find out what species they are"
    ],
    "reflectionNote": "",
    "reflectionNotes": [
      "One plant has small holes along its leaf edges; the other has none.",
      "The healthier plant is shaded by a wall during the hottest part of the day.",
      "Both plants have the same species on their nursery labels."
    ]
  },
  "sound": {
    "scene": "A song playing from a small speaker sounds crisp from the kitchen, but muddy and muffled two steps away on the couch.",
    "instincts": [
      "Walk around the room to find where it sounds clearest",
      "Look at what's sitting between the speaker and the couch",
      "Ask someone else in the room if they hear the same difference"
    ],
    "reflectionNote": "",
    "reflectionNotes": [
      "The vocals snap back into focus the moment you step out from behind the tall armchair.",
      "The speaker is tucked inside a deep bookshelf facing the kitchen doorway instead of the couch.",
      "They hear the muffled vocals too, but notice the bass actually sounds louder on the couch."
    ]
  },
  "making": {
    "scene": "A friend needs something to hold a phone upright and has several ordinary objects nearby. There is no need to buy anything.",
    "instincts": [
      "Try combining two objects",
      "Sketch a few possibilities",
      "Look for an existing object that already works"
    ],
    "reflectionNote": "",
    "reflectionNotes": [
      "A folded piece of cardboard holds the phone until you tap the screen.",
      "Your sketch reveals the charging cable needs room underneath.",
      "An upside-down mug holds the phone, but hides the speaker."
    ]
  },
  "behavior": {
    "scene": "Two people get the same feedback; one feels encouraged and the other dismissed. You overhear both reactions.",
    "instincts": [
      "Compare the wording and context",
      "Imagine each person's perspective",
      "Ask what each expected to hear"
    ],
    "reflectionNote": "",
    "reflectionNotes": [
      "The same words were spoken privately to one person and in front of a group to the other.",
      "One person treats the feedback as a useful tip; the other thought their effort had gone unnoticed.",
      "One expected advice while the other expected acknowledgement of what was already working."
    ]
  },
  "food": {
    "scene": "Two people use the same ingredients but get different results. You have a chance to find out why.",
    "instincts": [
      "Compare the method",
      "Ask what each person changed",
      "Look for the effect of one ingredient"
    ],
    "reflectionNote": "",
    "reflectionNotes": [
      "One person stirred constantly; the other let the mixture sit for several minutes.",
      "Neither changed the ingredients, but one used them straight from the refrigerator.",
      "The same amount of flour was measured differently: scooped versus gently spooned."
    ]
  },
  "tech": {
    "scene": "A friend's phone keeps draining from full to dead by lunchtime, even though they barely used it.",
    "instincts": [
      "Check the battery settings to see what's running in the background",
      "Trace what changed right before the problem started",
      "Ask how they usually charge and use it during the morning"
    ],
    "reflectionNote": "",
    "reflectionNotes": [
      "A single weather widget has been polling GPS nonstop for six hours straight.",
      "It started right after they moved into a downstairs apartment with almost no cell signal.",
      "They keep it plugged into a loose car charger that disconnects every time they hit a bump."
    ]
  },
  "stories": {
    "scene": "Two friends tell you about the exact same ten-minute power outage at a crowded grocery store—one makes it sound hilarious, the other makes it sound tense.",
    "instincts": [
      "Find the specific details both versions agree on",
      "Notice what each person left out to make their version work",
      "Ask a third person who was there what they remember"
    ],
    "reflectionNote": "",
    "reflectionNotes": [
      "Both agree the automatic doors stopped halfway and someone shouted, but disagree on whether people laughed or froze.",
      "One skipped the part where a cart knocked over a stack of cans; the other skipped a clerk handing out small flashlights and cracking jokes.",
      "The third person barely noticed the drama—they spent the ten minutes chatting in the checkout line."
    ]
  },
  "systems": {
    "scene": "A group keeps missing deliveries even though everyone is working hard. The same mix-up happens twice.",
    "instincts": [
      "Trace where information gets lost",
      "Ask each person how the process works",
      "Sketch a simpler sequence"
    ],
    "reflectionNote": "",
    "reflectionNotes": [
      "The delivery note is marked complete before the recipient receives it.",
      "Each person follows a different version of the same checklist.",
      "Removing one handoff exposes a missing piece of information nobody had been collecting."
    ]
  },
  "movement": {
    "scene": "You watch someone effortlessly carry a heavy, awkward box up a narrow flight of stairs that you've always struggled with.",
    "instincts": [
      "Notice where they're placing their hands and weight",
      "Try the same grip with a lighter box to feel the difference",
      "Ask them what trick they're using to keep their balance"
    ],
    "reflectionNote": "",
    "reflectionNotes": [
      "They tilt the box diagonally against their hip so they can still see the steps ahead.",
      "Shifting the weight closer to your torso immediately takes the strain off your forearms.",
      "They say the secret isn't strength—it's pausing for half a second at the landing to reset their footing."
    ]
  },
  "services": {
    "scene": "A neighbor is trying to sign up for a local utility-bill discount, but found three different websites with conflicting rules.",
    "instincts": [
      "Check which page is the official one and when it was updated",
      "List the two or three requirements side by side",
      "Ask what part of the form is actually holding them up"
    ],
    "reflectionNote": "",
    "reflectionNotes": [
      "Two pages are outdated blog summaries from three years ago; the official utility page has simpler rules.",
      "Putting them side by side shows the income limit was raised this year, so they qualify.",
      "They say the rules aren't the issue—the portal asks for a PDF of a bill they only get on paper."
    ]
  },
  "organizing": {
    "scene": "A small kitchen counter is crowded every morning: the coffee mugs are hard to reach, and the keys keep getting lost. You want to make the space easier to use without buying anything.",
    "instincts": [
      "Watch how someone uses the counter",
      "Move the everyday items within easy reach",
      "Ask what keeps getting in the way"
    ],
    "reflectionNote": "",
    "reflectionNotes": [
      "Someone sets the keys down while reaching for the coffee mug, so they land behind it.",
      "Moving the mugs closer frees space, but the kettle cord now crosses the busiest spot.",
      "The person who uses the counter most says the morning rush is the problem, not the number of objects."
    ]
  },
  "investigating": {
    "scene": "Two neighbors swear by completely different reasons why the streetlights on your block always flicker right after rain. Neither has actually checked.",
    "instincts": [
      "Watch the next time it rains to see which lights flicker first",
      "Look up how streetlights are wired on a city or utility map",
      "Ask someone who's lived on the block longer when it started"
    ],
    "reflectionNote": "",
    "reflectionNotes": [
      "Only the three lights on the east side of the street flicker, always starting with the one by the storm drain.",
      "The utility map shows those poles share an older underground splice box.",
      "A neighbor down the street says it started right after a tree root was dug up two summers ago."
    ]
  },
  "own": {
    "scene": "Imagine a moment involving something you've wondered about. You have a chance to see a little more of how it works.",
    "instincts": [
      "Try a small part myself",
      "Watch how someone else approaches it",
      "Ask a question about what interests me"
    ],
    "reflectionNote": "",
    "reflectionNotes": [
      "Trying the smallest piece reveals a step you had underestimated.",
      "Watching someone work reveals a little decision they make almost without pausing.",
      "The person you ask gives two plausible explanations, neither of which you had considered."
    ]
  }
};


const BRANCH_FORKS = {
  "repair": [
    {
      "prompt": "What would you try next?",
      "options": [
        "Compare the scrape with the runners",
        "Gently move the empty drawer and watch the scrape",
        "Look for debris along the track"
      ],
      "outcomes": [
        "The runner lines up with the scrape.",
        "The drawer shifts sideways just before it catches.",
        "A tiny piece of wood is lodged beside the runner."
      ]
    },
    {
      "prompt": "What would you try next?",
      "options": [
        "Compare the height at the front and back",
        "See whether a loose screw is visible",
        "Compare the runner with a matching drawer"
      ],
      "outcomes": [
        "The difference is greatest at the back.",
        "One mounting screw has shifted in its slot.",
        "The matching runner sits higher at the rear."
      ]
    },
    {
      "prompt": "What would you try next?",
      "options": [
        "Ask what changed when the cabinet was moved",
        "Check whether the cabinet sits level",
        "Compare how the drawer opens with the cabinet on a level surface"
      ],
      "outcomes": [
        "It was moved onto a slightly uneven floor.",
        "One corner sits lower than the others.",
        "The catch becomes less noticeable."
      ]
    }
  ],
  "design": [
    {
      "prompt": "What would you try next?",
      "options": [
        "Add the words 'one day only' beside the date",
        "Ask what makes it look like a recurring event",
        "Make the event title more specific"
      ],
      "outcomes": [
        "Readers now understand it is a single event.",
        "The weekly calendar layout suggested a recurring meeting.",
        "Readers recognize it as a special event."
      ]
    },
    {
      "prompt": "What would you try next?",
      "options": [
        "Move the date near the photo",
        "Watch where a second reader looks",
        "Try a smaller photo and larger date"
      ],
      "outcomes": [
        "The reader notices both together.",
        "The second reader focuses on the headline instead.",
        "The date becomes easier to locate."
      ]
    },
    {
      "prompt": "What would you try next?",
      "options": [
        "Put 'free admission' near the date",
        "Ask what people need to know before deciding",
        "Ask which detail makes people decide to attend"
      ],
      "outcomes": [
        "People notice the event is free without searching.",
        "Several ask whether they need to register.",
        "One person says knowing the cost matters most."
      ]
    }
  ],
  "community": [
    {
      "prompt": "What would you try next?",
      "options": [
        "Ask what the text from their friend said",
        "Stick around to see what happens when the doors open",
        "Ask whether anyone else got the same message"
      ],
      "outcomes": [
        "The message included a small bakery emoji but no explanation.",
        "Someone sets out a chalkboard with three items on it.",
        "Several people got it from the same local chat."
      ]
    },
    {
      "prompt": "What would you try next?",
      "options": [
        "Look for a bakery sign nearby",
        "Watch what people carry when they leave",
        "Compare the bags with what the flyer shows"
      ],
      "outcomes": [
        "A tiny flyer in a café window announces a pop-up bakery.",
        "People emerge with warm loaves in their totes.",
        "The flyer invites people to bring a bag for fresh bread."
      ]
    },
    {
      "prompt": "What would you try next?",
      "options": [
        "Look for a recent notice about that address",
        "Ask someone how they found out about the place",
        "Check when the address listing was last updated"
      ],
      "outcomes": [
        "A local post mentions a temporary event in the old shop.",
        "They point to a flyer taped inside a nearby café window.",
        "The listing is two years old; it tells you little about today's event."
      ]
    }
  ],
  "nature": [
    {
      "prompt": "What would you try next?",
      "options": [
        "Check whether nearby leaves have similar holes",
        "Watch for insects on the damaged plant",
        "Compare damaged and undamaged leaves on the same plant"
      ],
      "outcomes": [
        "Another plant has the same holes, but only on its lower leaves.",
        "A small caterpillar appears beneath a leaf.",
        "Damage clusters on the newer leaves."
      ]
    },
    {
      "prompt": "What would you try next?",
      "options": [
        "Compare the soil moisture in both spots",
        "Watch how the shadows move later in the day",
        "Compare how hot the soil feels in both spots"
      ],
      "outcomes": [
        "The shaded soil stays damp for longer.",
        "The healthier plant gets several fewer hours of direct sun.",
        "The uncovered patch is warmer."
      ]
    },
    {
      "prompt": "What would you try next?",
      "options": [
        "Compare plants of that species in other spots",
        "Find out whether the two are the same age",
        "Compare the plant labels for variety"
      ],
      "outcomes": [
        "Several of the same species look different in different locations.",
        "One nursery label shows a much later planting date.",
        "The labels show the same species but different varieties."
      ]
    }
  ],
  "sound": [
    {
      "prompt": "What would you try next?",
      "options": [
        "Move around the other side of the armchair",
        "Compare the sound with the chair out of the way in your imagined setup",
        "Listen at the same distance without the chair in the way"
      ],
      "outcomes": [
        "The vocals become clear again on the other side.",
        "The muffled patch shifts when the chair is moved.",
        "The vocals sound clearer there."
      ]
    },
    {
      "prompt": "What would you try next?",
      "options": [
        "Pull the speaker two inches forward on the shelf",
        "Turn the speaker slightly toward the couch and compare",
        "Compare the sound at the kitchen doorway after turning it"
      ],
      "outcomes": [
        "The muddiness drops immediately.",
        "The couch sounds clearer, though the kitchen loses a little volume.",
        "The doorway now sounds less clear."
      ]
    },
    {
      "prompt": "What would you try next?",
      "options": [
        "Compare a bass-heavy passage with a spoken passage",
        "Listen from another spot at the same distance",
        "Ask whether speech or bass matters most for listening"
      ],
      "outcomes": [
        "Speech sounds muffled while the bass remains strong.",
        "The bass changes near the wall, even at the same distance.",
        "They say speech clarity is what bothers them."
      ]
    }
  ],
  "making": [
    {
      "prompt": "What would you try next?",
      "options": [
        "Widen the cardboard base",
        "Try tapping the phone from a different angle",
        "Try the stand with the phone lying sideways"
      ],
      "outcomes": [
        "The wider base reduces the wobble.",
        "The stand tips when tapped near the top.",
        "The shorter profile is more stable."
      ]
    },
    {
      "prompt": "What would you try next?",
      "options": [
        "Leave a gap for the cable",
        "Route the cable out the side in your sketch",
        "Sketch a notch that fits the cable"
      ],
      "outcomes": [
        "The phone can charge while standing upright.",
        "The cable stops pressing against the base.",
        "The notch leaves the bottom of the phone supported."
      ]
    },
    {
      "prompt": "What would you try next?",
      "options": [
        "Try turning the mug around",
        "Use another object to lift the phone slightly",
        "Try a different existing object beside the mug"
      ],
      "outcomes": [
        "The speaker is no longer blocked, but the screen tilts.",
        "The sound clears without changing the mug.",
        "A shallow bowl supports the phone without blocking sound."
      ]
    }
  ],
  "behavior": [
    {
      "prompt": "What would you try next?",
      "options": [
        "Ask how each felt about receiving feedback in public",
        "Compare an example given privately",
        "Ask whether the person had a chance to respond"
      ],
      "outcomes": [
        "One says being singled out made it hard to hear the advice.",
        "Both respond differently when nobody else is watching.",
        "They say they couldn't ask for clarification in front of the group."
      ]
    },
    {
      "prompt": "What would you try next?",
      "options": [
        "Ask what effort the person wanted recognized",
        "Compare what happened before the feedback",
        "Ask what they hoped the other person would notice"
      ],
      "outcomes": [
        "They had spent extra time fixing a problem nobody noticed.",
        "The other person had specifically requested a tip.",
        "They describe a specific improvement they made."
      ]
    },
    {
      "prompt": "What would you try next?",
      "options": [
        "Try phrasing the feedback as a question first",
        "Ask what kind of response each wanted",
        "Try asking if they want feedback before offering it"
      ],
      "outcomes": [
        "One clarifies that they were looking for an acknowledgement.",
        "The other asks for a specific suggestion.",
        "One asks for a suggestion; the other wants to finish first."
      ]
    }
  ],
  "food": [
    {
      "prompt": "What would you try next?",
      "options": [
        "Compare the mixtures after equal resting time",
        "Repeat the method changing only stirring time",
        "Compare what the mixtures look like before cooking"
      ],
      "outcomes": [
        "The textures become more alike after resting.",
        "The constantly stirred mixture develops differently.",
        "The rested mixture is visibly smoother."
      ]
    },
    {
      "prompt": "What would you try next?",
      "options": [
        "Let both sets of ingredients reach the same temperature",
        "Compare how long each mixture takes to combine",
        "Compare the timing at room temperature"
      ],
      "outcomes": [
        "The next batches look more similar.",
        "The colder mixture stays lumpy for longer.",
        "The second batches combine at a more similar speed."
      ]
    },
    {
      "prompt": "What would you try next?",
      "options": [
        "Measure both quantities by weight",
        "Compare the texture after using the same measured amount",
        "Observe the difference in measuring technique"
      ],
      "outcomes": [
        "The scooped cup contains substantially more flour.",
        "The textures become more alike with equal weights.",
        "Scooping packs noticeably more flour into the cup."
      ]
    }
  ],
  "tech": [
    {
      "prompt": "What would you try next?",
      "options": [
        "Turn off background refresh for that app and compare later",
        "Check whether the app can use location only when opened",
        "Check whether a recent update changed app permissions"
      ],
      "outcomes": [
        "Battery drain drops from 20% an hour to 2% in the fictional test.",
        "Location access stops after the widget closes.",
        "Location permissions changed after the update."
      ]
    },
    {
      "prompt": "What would you try next?",
      "options": [
        "Compare battery use upstairs where the signal is stronger",
        "Test whether Wi-Fi calling changes battery use",
        "Compare with airplane mode in the imagined test"
      ],
      "outcomes": [
        "The phone drains more slowly upstairs.",
        "With Wi-Fi calling, the phone spends less time searching for a tower.",
        "The phone loses far less charge when it is not searching for a signal."
      ]
    },
    {
      "prompt": "What would you try next?",
      "options": [
        "Try a known-good charger while parked",
        "Check whether the phone actually reaches full charge before leaving",
        "Compare the battery reading before and after the drive"
      ],
      "outcomes": [
        "The charging indicator stays steady.",
        "It had been disconnecting before the battery was fully charged.",
        "It barely increased despite being plugged in."
      ]
    }
  ],
  "stories": [
    {
      "prompt": "What would you try next?",
      "options": [
        "Ask what happened right after the lights came back on",
        "Compare where each friend was standing in the store",
        "Ask whether the shout was a warning or a joke"
      ],
      "outcomes": [
        "Everyone cheered when the lights returned, which may explain the fun account.",
        "The tense friend was in the back aisle with no windows; the other was standing right by the sunny front glass.",
        "Neither friend heard the exact words."
      ]
    },
    {
      "prompt": "What would you try next?",
      "options": [
        "Ask why each left out those details",
        "Tell both omitted details together",
        "Compare the stories in chronological order"
      ],
      "outcomes": [
        "One was focused on the crash and the other on the jokes.",
        "The story now contains both confusion and humor.",
        "The cans fell before the clerk made jokes."
      ]
    },
    {
      "prompt": "What would you try next?",
      "options": [
        "Ask where the third person was standing",
        "Ask which parts they could actually see",
        "Ask what the third person remembers most vividly"
      ],
      "outcomes": [
        "They were near the front glass away from the dark aisles.",
        "They heard the shout but couldn't see the cans fall.",
        "They remember people helping each other at checkout."
      ]
    }
  ],
  "systems": [
    {
      "prompt": "What would you try next?",
      "options": [
        "Ask who marks a delivery complete",
        "Trace one order until it reaches the recipient",
        "Ask how the recipient knows the delivery arrived"
      ],
      "outcomes": [
        "The sender marks it complete when it leaves their desk.",
        "The recipient never gets the arrival message.",
        "They rely on a message that isn't sent."
      ]
    },
    {
      "prompt": "What would you try next?",
      "options": [
        "Compare the versions of the checklist",
        "Ask what each person expects the next person to do",
        "Find the version most recently changed"
      ],
      "outcomes": [
        "One version omits the final confirmation step.",
        "Both people thought the other was confirming receipt.",
        "The latest version is only on one person's computer."
      ]
    },
    {
      "prompt": "What would you try next?",
      "options": [
        "Add the missing detail to a single test order",
        "Ask who needs that information first",
        "Try a simple shared checklist"
      ],
      "outcomes": [
        "The next person immediately understands where it goes.",
        "The recipient needs it before the delivery leaves.",
        "The missing detail becomes visible to everyone involved."
      ]
    }
  ],
  "movement": [
    {
      "prompt": "What would you try next?",
      "options": [
        "Watch how they handle the tight turn at the top",
        "Notice where the box rests against their body",
        "Watch how they keep the stairs in view"
      ],
      "outcomes": [
        "They pivot their feet before turning.",
        "The box stays close without blocking their view.",
        "The tilted box leaves a clear line of sight."
      ]
    },
    {
      "prompt": "What would you try next?",
      "options": [
        "Compare the grip with an empty box on level ground",
        "Watch how they set the box down",
        "Compare the effort of holding it farther away on level ground"
      ],
      "outcomes": [
        "The closer grip takes less effort to hold.",
        "They bend their knees and set down one corner first.",
        "The farther grip takes noticeably more effort."
      ]
    },
    {
      "prompt": "What would you try next?",
      "options": [
        "Watch where they pause on the landing",
        "Ask why they reset their footing",
        "Watch whether they always pause or only at turns"
      ],
      "outcomes": [
        "They stop before turning rather than during the turn.",
        "They explain that the new direction needs a different stance.",
        "They pause when a change of direction is needed."
      ]
    }
  ],
  "services": [
    {
      "prompt": "What would you try next?",
      "options": [
        "Check whether the official page has an application checklist",
        "Find the official help number",
        "Compare the official page with the outdated copies"
      ],
      "outcomes": [
        "The checklist asks for a recent bill and one verification item.",
        "The utility offers help with the application.",
        "One old page lists paperwork the new page no longer mentions."
      ]
    },
    {
      "prompt": "What would you try next?",
      "options": [
        "Check the date of the new income limit",
        "Ask whether other requirements still apply",
        "Find the exact date when the new rules apply"
      ],
      "outcomes": [
        "The updated figure applies this year.",
        "They still need to verify their account before approval.",
        "The newer rules apply to applications submitted this month."
      ]
    },
    {
      "prompt": "What would you try next?",
      "options": [
        "Check if the utility accepts a phone photo of the paper bill",
        "Look for a phone number to complete signup without uploading",
        "Ask if the utility has a walk-in application option"
      ],
      "outcomes": [
        "A clear photo works if the account number is visible.",
        "The phone line lets them verify their account without an upload.",
        "The office can scan a paper bill at an appointment."
      ]
    }
  ],
  "organizing": [
    {
      "prompt": "What would you try next?",
      "options": [
        "Give the keys a spot near where they reach for the mug",
        "Watch what happens when someone comes in carrying bags",
        "Try a small tray beside the mugs"
      ],
      "outcomes": [
        "The keys no longer disappear behind the mugs.",
        "With both hands occupied, they put the keys down in the first open spot.",
        "The keys land in the tray instead of behind the cups."
      ]
    },
    {
      "prompt": "What would you try next?",
      "options": [
        "Move the kettle closer to its outlet in the imagined setup",
        "Try a different mug arrangement that leaves the cord clear",
        "Ask which items need to share that counter"
      ],
      "outcomes": [
        "The cord no longer crosses the space people reach through.",
        "The mugs stay accessible and the busiest spot is clear.",
        "The person says they rarely use two items that could move elsewhere."
      ]
    },
    {
      "prompt": "What would you try next?",
      "options": [
        "Watch the first two minutes of the morning routine",
        "Ask which item they need first when leaving",
        "Try a two-minute routine with one item moved"
      ],
      "outcomes": [
        "Two people reach for the same space at once.",
        "They need keys before coffee, but the keys are usually behind the mugs.",
        "The second person now has room to reach without waiting."
      ]
    }
  ],
  "investigating": [
    {
      "prompt": "What would you try next?",
      "options": [
        "Check if the same lights flicker on a windy dry night",
        "Observe the first pole from a safe distance in daylight",
        "Compare with lights on the other side of the street"
      ],
      "outcomes": [
        "They stay steady in high wind, suggesting moisture may matter.",
        "A crack in the concrete collar is where rainwater pools.",
        "Those lights stay steady during the rain."
      ]
    },
    {
      "prompt": "What would you try next?",
      "options": [
        "Compare which poles share the same circuit",
        "Report the pattern to the utility and ask what they find",
        "Check what other lights are unaffected on the public map"
      ],
      "outcomes": [
        "The three affected poles share a circuit; the others do not.",
        "The utility logs a possible fault for a professional inspection.",
        "The affected lights share a route the others do not."
      ]
    },
    {
      "prompt": "What would you try next?",
      "options": [
        "Ask if the flicker began immediately after the work",
        "Check public records for when the work took place",
        "Compare what the neighbor remembers with maintenance dates"
      ],
      "outcomes": [
        "The neighbor remembers the first rainy evening afterward.",
        "The dates align, but that doesn't establish the cause.",
        "The date fits the report, but it is still only a clue."
      ]
    }
  ],
  "own": [
    {
      "prompt": "What would you try next?",
      "options": [
        "Try a smaller version of the unexpected step",
        "Compare it with a different approach",
        "Ask which part of the step matters most"
      ],
      "outcomes": [
        "The smaller version reveals which part needs more attention.",
        "The alternative bypasses a step you initially thought was necessary.",
        "The reason for the step becomes clearer."
      ]
    },
    {
      "prompt": "What would you try next?",
      "options": [
        "Ask why they make that particular decision",
        "Watch whether another person makes the same decision",
        "Compare the result when that step is skipped"
      ],
      "outcomes": [
        "They explain it saves them time later.",
        "Another person uses a different method to reach the same result.",
        "The difference depends on the situation."
      ]
    },
    {
      "prompt": "What would you try next?",
      "options": [
        "Find something that would distinguish the two explanations",
        "Ask for an example of each",
        "Look for an example that challenges both explanations"
      ],
      "outcomes": [
        "You identify one detail that could clarify the difference.",
        "The two examples overlap in one unexpected way.",
        "A third possibility appears."
      ]
    }
  ]
};
const VARIANT_FORKS = {"repair":[{"prompt":"What would you try next?","options":["Listen with the door nearly closed","Compare with the door open"],"outcomes":["The squeak starts only when the edge meets the frame.","With the door open, the hinges are quiet."]},{"prompt":"What would you try next?","options":["Compare the mark at the top and bottom","Ask whether the door was recently painted"],"outcomes":["The lower edge is the only place that rubs.","The paint was applied last week."]},{"prompt":"What would you try next?","options":["Check whether the door changes on a dry day","Compare the gap around the frame"],"outcomes":["The door moves more freely when the air is dry.","One gap is narrower than the others."]}],"design":[{"prompt":"What would you try next?","options":["Compare the first sign with the pickup location","Watch where a second customer stops"],"outcomes":["The sign points toward the cashier instead.","The next customer stops at the counter too."]},{"prompt":"What would you try next?","options":["Try placing the sign above the queue","Sketch an arrow rather than another sentence"],"outcomes":["People see it before joining the line.","The arrow makes the pickup location clearer."]},{"prompt":"What would you try next?","options":["Ask what happens when the pickup spot changes","Try a reversible sign"],"outcomes":["The old sign remains visible after lunch.","A two-sided sign makes the current spot apparent."]}],"services":[{"prompt":"What would you try next?","options":["Check whether evening appointments must be booked","Compare the time each visit would take"],"outcomes":["The evening slots require a reservation.","One appointment fits within half an hour."]},{"prompt":"What would you try next?","options":["Find a menu option for a person","Look for another official contact channel"],"outcomes":["The menu has a callback option.","The service has an online contact form."]},{"prompt":"What would you try next?","options":["Check for another nearby bus route","Ask whether phone appointments are available"],"outcomes":["The alternate route stops a block farther away.","A phone appointment is offered."]}],"making":[{"prompt":"What would you try next?","options":["Try widening the lamp base in a sketch","Compare its balance with the cord slack"],"outcomes":["The wider sketch leaves less room for tipping.","With no pull from the cord, it stands steadily."]},{"prompt":"What would you try next?","options":["Route the cord toward the back","Leave some slack before the edge"],"outcomes":["The sideways pull decreases.","A small amount of movement no longer tugs the lamp."]},{"prompt":"What would you try next?","options":["Compare two angles of the lamp","Ask which position someone actually needs"],"outcomes":["One position is noticeably steadier.","The preferred light angle needs the base nearer the center."]}],"sound":[{"prompt":"What would you try next?","options":["Listen farther from the wall","Compare the same passage in the center"],"outcomes":["The bass changes again near the center.","The low notes sound more balanced there."]},{"prompt":"What would you try next?","options":["Compare speech with a bare floor nearby","Listen with the same speaker position in both rooms"],"outcomes":["Speech sounds sharper without the rug.","The room still changes the sound even at the same distance."]},{"prompt":"What would you try next?","options":["Compare whether low notes change with distance","Ask which words are easiest to hear"],"outcomes":["Low notes become stronger in a corner.","The speaker hears consonants clearly but misses bass notes."]}],"nature":[{"prompt":"What would you try next?","options":["Follow the tracks from a distance","Look for marks near the hedge"],"outcomes":["The marks continue under the hedge.","A gap in the hedge has similar tracks."]},{"prompt":"What would you try next?","options":["Compare where the stems bend","Look for a mark on something beside them"],"outcomes":["The stems lean in one direction.","A nearby stake has been pushed sideways."]},{"prompt":"What would you try next?","options":["Watch whether other birds avoid the spot","Look for something near the flowers"],"outcomes":["Another bird lands outside the cluster.","A small patch of disturbed soil is visible."]}],"organizing":[{"prompt":"What would you try next?","options":["Watch what happens as the door swings","Try a space beyond its swing in your imagined layout"],"outcomes":["The door covers the unused spot.","The objects are accessible when the door opens."]},{"prompt":"What would you try next?","options":["Move the bag to a higher hook in the imagined layout","Watch the path when someone carries another bag"],"outcomes":["The walking route opens up.","They need room to turn while carrying it."]},{"prompt":"What would you try next?","options":["Try a key tray before the shoe area","Ask where people set down bags when arriving"],"outcomes":["The keys are easier to pick up first.","They set bags down beside the door."]}],"community":[{"prompt":"What makes you want to look closer?","options":["Compare the drawings","See whether the dates have something in common","Find out who started it"],"outcomes":["Some drawings show trees, a playground, and books.","The dates are mostly from the past two days.","The first ribbon was added by someone who walks past the fence regularly."]},{"prompt":"What would you like to know?","options":["Ask what the first ribbon said","Find out why others joined in","Watch how the display changes"],"outcomes":["It said, ‘A place for kids to play.’","Several people liked the idea of leaving a small hope without signing their names.","New ribbons appear beside ones with similar drawings."]},{"prompt":"Where could this curiosity take you?","options":["Read what people hope for","Find out how the idea began","Imagine what you would add"],"outcomes":["Some hope for a garden, others a place to meet or a safer crossing.","A neighbor wanted a simple way to hear what people wished for.","You notice that your own wish could fit on a ribbon too."]}],"investigating":[{"prompt":"What would you try next?","options":["Compare a weekday with a weekend","Check whether the clock is moved on weekends"],"outcomes":["The change happens when the weekday routine begins.","It stays in one spot on weekends."]},{"prompt":"What would you try next?","options":["Look for a second detail that separates the explanations","Compare the clock with a reliable reference"],"outcomes":["The amount lost varies even on similar days.","The difference begins at roughly the same time."]},{"prompt":"What would you try next?","options":["Ask why it gets moved","Observe the next move without changing the setup"],"outcomes":["It is moved to make room for morning activities.","It is briefly tilted each time."]}],"own":[{"prompt":"What would you try next?","options":["Try a similar small step in another setting","Compare what changes when you repeat it"],"outcomes":["The detail matters more in the second setting.","The repeated step is easier to notice."]},{"prompt":"What would you try next?","options":["Ask why both use that step","See if one can skip it"],"outcomes":["Both depend on the same information.","The shortcut works only in one case."]},{"prompt":"What would you try next?","options":["Ask what outcome each person wants","Compare the trade-off each approach makes"],"outcomes":["Their goals differ more than their methods.","One prioritizes speed and the other accuracy."]}],"holes":[{"prompt":"What would you try next?","options":["Watch from a little farther away","Compare the smaller holes"],"outcomes":["An insect visits a small hole but not the large one.","The smaller openings are surrounded by finer soil."]},{"prompt":"What would you try next?","options":["Compare the shape of the soil piles","Look for tracks without disturbing the holes"],"outcomes":["The larger pile has coarser particles.","Small tracks lead away from the opening."]},{"prompt":"What would you try next?","options":["Compare the descriptions with the actual opening","Observe the area at another time"],"outcomes":["Two candidates have similar openings.","A different insect appears nearby."]}],"worms":[{"prompt":"What would you try next?","options":["Compare the moisture on each side","Watch how quickly the grass drains"],"outcomes":["The sidewalk edge has standing water nearby.","The grass remains wet after the pavement dries."]},{"prompt":"What would you try next?","options":["Watch where shade moves","Compare a sunny and shaded patch"],"outcomes":["Several worms head toward the longest shaded patch.","The shaded patch stays damp longer."]},{"prompt":"What would you try next?","options":["Compare two explanations against the observed movement","Check whether the same pattern appears after another rain"],"outcomes":["One explanation accounts for the moisture but not the direction.","The pattern differs when the rain is lighter."]}],"stories":[{"prompt":"What would you explore next?","options":["Ask what happened when the bus finally arrived","Compare which details both accounts mention"],"outcomes":["They agree everyone boarded, but differ on whether people complained.","Both recall a long wait; sharing the umbrella appears in only one account."]},{"prompt":"What would you explore next?","options":["Ask what each was paying attention to","Compare the accounts in sequence"],"outcomes":["Their priorities explain which details they noticed.","The rain began before the bus was delayed."]},{"prompt":"What would you explore next?","options":["Look at what was visible from each position","Ask whether they heard the same thing"],"outcomes":["The shelter obscures part of the sidewalk.","The traffic was louder outside the shelter."]}],"tech":[{"prompt":"What would you explore next?","options":["Compare a still object indoors","Compare a moving object in brighter light"],"outcomes":["The still object is sharp indoors.","The moving object becomes clearer in bright light."]},{"prompt":"What would you explore next?","options":["Move the imagined subject nearer a lamp","Compare an indoor photo with one by a window"],"outcomes":["More light reduces the blur.","The window image has more detail."]},{"prompt":"What would you explore next?","options":["Try photographing the same subject earlier in the day","Compare photos taken under different room lights"],"outcomes":["The daytime image is sharper.","The dimmer room produces more blur."]}],"systems":[{"prompt":"What would you explore next?","options":["Find where the two sorting paths overlap","Try giving each volunteer one stage"],"outcomes":["Both volunteers revisit the same stack.","The repeated handling decreases."]},{"prompt":"What would you explore next?","options":["Compare a book that fits both rules","Try a label carrying both categories"],"outcomes":["It belongs to both a genre and an age group.","Both volunteers can place it without resorting."]},{"prompt":"What would you explore next?","options":["Test the label on an ambiguous book","Ask what shelves the final labels need to match"],"outcomes":["The label reveals one unresolved category.","The shelves need a separate place for mixed categories."]}],"food":[{"prompt":"What would you explore next?","options":["Compare thick and thin slices","Compare a whole piece with a cut piece"],"outcomes":["Thin slices brown faster in this example.","The whole fruit changes less visibly."]},{"prompt":"What would you explore next?","options":["Try the same preparation with and without lemon","Look at the difference where lemon touches the fruit"],"outcomes":["The lemon-treated pieces brown more slowly.","Browning is less visible on treated surfaces."]},{"prompt":"What would you explore next?","options":["Move the imagined bowls to the same spot","Compare the bowls after equal time"],"outcomes":["The difference is smaller under equal conditions.","One still browns faster, suggesting another factor."]}],"movement":[{"prompt":"What would you explore next?","options":["Watch when the next stride changes","Compare the approach without the obstacle"],"outcomes":["The adjustment begins well before the obstacle.","Both return to a more regular rhythm."]},{"prompt":"What would you explore next?","options":["Observe where they look after crossing","Compare their timing when the obstacle is moved"],"outcomes":["They look toward the next step.","They adjust earlier when the placement changes."]},{"prompt":"What would you explore next?","options":["Compare the step before and after the obstacle","Watch whether both land in the same position"],"outcomes":["One shortens the step before crossing.","They land at different distances."]}]};
const REPLAY_SCENES = {"repair":["A door squeaks only when it is nearly closed, even though its hinges were just cleaned.",["Listen near each hinge","Look for where the door rubs","Ask when the squeak began"],["The sound comes from the frame, not the hinges.","A thin line of paint has worn away at the bottom.","It began after a humid week."]],"design":["A café has a clear menu, but customers keep asking where to collect orders.",["Watch a new customer enter","Sketch a sign for pickup","Ask the barista what gets confused"],["Customers follow the first sign they notice.","A sign at eye level would be hidden by the queue.","The pickup spot changes at lunchtime."]],"services":["A local resource list offers three places to find help, but one is only open during working hours.",["Compare opening hours","Check how to make contact","Ask what would make it easier to visit"],["One location has evening appointments.","One number goes straight to a recorded menu.","A nearby bus stop has no service after dark."]],"making":["A small desk lamp tips over whenever its cord is moved.",["Look for a wider base","Sketch a cord guide","Try balancing it with an existing object"],["The base is heavier than it looks but unusually narrow.","The cord pulls against the very edge of the desk.","A small change in angle makes a large difference."]],"sound":["A speaker sounds clear in one room and muffled in another.",["Listen in the corners","Compare the room surfaces","Ask another person where it sounds best"],["The bass changes as you walk toward the wall.","One room has a thick rug and upholstered chairs.","Your listener notices speech clearly but misses the low notes."]],"nature":["A patch of flowers looks untouched except for a cluster of bent stems.",["Look for tracks","Compare where the stems bend","Watch the patch for a minute"],["Tiny marks lead away toward a hedge.","The stems bend at nearly the same height.","A bird lands nearby but avoids the cluster."]],"organizing":["A shared entryway has a pile of shoes and bags, but there is unused floor space beside the door.",["Watch where people put things","Try a different arrangement","Ask what people need on the way out"],["The unused space is behind the door when it opens.","A bag placed near the hooks blocks the walking route.","People need the keys before they put on their shoes."]],"community":["On your usual route, you notice dozens of small colorful ribbons tied to a fence that was bare yesterday. A few more appear as the day goes on.",["Look closely at what is written on the ribbons","Ask someone nearby what they mean","Look for a sign or announcement explaining it"],["Several ribbons have handwritten dates and little drawings, but no names.","A person nearby says it started with one ribbon yesterday morning.","A small handwritten notice invites people to add a ribbon for something they hope to see happen in the neighborhood."]],"investigating":["A clock loses time only on certain days.",["Compare when it happens","Look for a second explanation","Ask someone what they'd check"],["The clock never loses time on weekends.","One explanation fits the timing but not the amount lost.","Someone remembers the clock being moved each weekday."]],"own":["You find two different ways to approach something you are curious about, and one takes far less effort.",["Try the smallest version","Watch the two approaches","Ask why people choose each one"],["The smaller version reveals a detail you had missed.","Both approaches share one unexpected step.","The answer depends on what people want from the experience."]],"stories":["Three people describe a sudden downpour at a bus stop. One remembers chaos, another remembers strangers helping, and the third remembers almost nothing unusual.",["Compare their accounts","Look at what each person noticed","Ask where each stood"],["All three remember a bus arriving late, but only one remembers someone sharing an umbrella.","The first watched the traffic, the second watched people, and the third was reading.","One was under the shelter while the others were outside."]],"tech":["A friend's phone takes unusually blurry photos indoors, but outdoors the pictures are sharp.",["Compare two images","Look at the lighting","Ask when it started"],["The blur appears on moving subjects, not still objects.","The indoor room is much dimmer than it seems to your eyes.","It started when they began taking photos in the evening."]],"systems":["Two volunteers try to organize a pile of donated books. They both work hard, but keep sorting the same books twice.",["Watch the path a book takes","Compare their sorting rules","Try a shared label"],["Books pass through both volunteers before reaching a shelf.","One sorts by genre while the other sorts by age group.","A shared label reveals which books need both categories."]],"food":["Two bowls of the same sliced fruit look different after sitting out. One has browned much faster.",["Compare their surfaces","Ask what was added","Compare where the bowls sat"],["The faster-browning pieces have more exposed cut surfaces.","The slower-browning bowl had a little lemon juice added.","One bowl was closer to a warm sunny window."]],"movement":["Two people step over a low obstacle in different ways. One slows down before it, while the other adjusts their stride early.",["Watch the timing","Compare where their eyes look","Compare how they place their feet"],["One changes speed several steps before the obstacle.","The other looks beyond it rather than directly down.","Their final steps are different lengths."]]};
const HISTORY = "curiositySceneHistory";
const SETTINGS = "curiositySceneSettings";
const inFlight = new Map();
const OTHER = "Something else / still curious";
const consentKey = id => "entrepalooza-ai-notice-v1:" + id;
const scoped = (key,userId) => key + "::user::" + userId;
const allHistory = userId => Object.values(readStore(scoped(HISTORY,userId),{}) || {});
function remember(userId,key,entry) {
  if (!userId || getProgressUserId() !== userId) return;
  const storeKey = scoped(HISTORY,userId);
  const old = readStore(storeKey,{}) || {};
  writeStore(HISTORY,{...old,[key]:{...entry,at:Date.now()}});
}
function legacyHistory(answers) {
  return Object.entries(SCENES).flatMap(([id,s])=>{
    const reaction=answers["M1-L1#scene-"+id];
    return reaction ? [{id,scene:s.scene,reaction,instincts:s.instincts}] : [];
  });
}
function priorScenes(userId,answers,sceneId) {
  const items=[...allHistory(userId).sort((a,b)=>b.at-a.at),...legacyHistory(answers)];
  // Recent scenes plus same-interest encounters first. Do not send journal or workbook free text.
  const ordered=[...items.filter(x=>x.id===sceneId),...items];
  const unique=new Map();
  for(const item of ordered) if(item.scene&&!unique.has(item.scene)) unique.set(item.scene,{scene:item.scene.slice(0,750),reaction:typeof item.reaction==="string"&&item.instincts?.includes(item.reaction)?item.reaction.slice(0,180):""});
  return [...unique.values()].slice(0,12);
}
async function generateScene(userId,key,title,id,topic,answers) {
  const requestKey=userId+":"+key;
  if (!inFlight.has(requestKey)) inFlight.set(requestKey,(async()=>{
    const {data:{session}}=await supabase.auth.getSession();
    if(!session?.access_token||session.user?.id!==userId) throw Error("Sign in again.");
    const prior=priorScenes(userId,answers,id);
    const response=await fetch("/api/discoveryCompanion",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+session.access_token},body:JSON.stringify({mode:"curiosity_scene",title,topic,prior,sampleConsent:true})});
    const data=await response.json();
    if(!response.ok||!data.ok||!data.scene)throw Error("Couldn't prepare a fresh scene.");
    return data.scene;
  })().finally(()=>inFlight.delete(requestKey)));
  return inFlight.get(requestKey);
}
export function CuriosityScene(props) {
  if(props.id==="nature")return <NatureClue key={props.source+":"+props.round} {...props}/>;
  if(props.id==="sound")return <SoundClue key={props.source+":"+props.round} {...props}/>;
  if(props.id==="own")return <OwnClue key={props.source+":"+props.round} {...props} generate={(userId,key,title,id,topic)=>generateScene(userId,key,title,id,topic,readStore("answers",{}))}/>;
  if(ARTIFACT_IDS.includes(props.id))return <InspectArtifact key={props.id+":"+props.source+":"+props.round} {...props}/>;
  if(props.id==="behavior")return <PerspectiveExperience key={props.source+":"+props.round} {...props}/>;
  return <BranchingScene {...props}/>;
}
function BranchingScene({ id, title, scene, instincts, reflectionNote, savedReaction, onReaction, source="workbook", round=0, onScene, onNext }) {
  const {user,isAuthenticated}=useAuth();
  const userId=isAuthenticated&&user?.id?String(user.id):"";
  const sync=useSyncStatus();
  const answers=useAnswers();
  useStore(HISTORY,{});
  useStore(SETTINGS,{});
  const settings=userId?readStore(scoped(SETTINGS,userId),{}):{};
  const key=source+":"+id+":"+round;
  const example=SCENES[id]||SCENES.own;
  const alternate = id==="nature" && source==="quick" ? {scene:"On a walk, you find a patch of bare ground surrounded by tiny round holes. A few ants move in and out, but one hole is much larger than the others. What would you investigate?",instincts:["Watch which creatures enter each hole","Compare the soil around the holes","Look up what makes holes that size"],consequences:["You notice the ants avoid the largest hole.","The soil by the larger opening is piled in a different shape.","You find several possible explanations, but none is confirmed."],reflectionNote:"Which clue would you want to follow?"} : id==="nature" && source==="sampler" ? {scene:"After a rainstorm, a sidewalk is covered in earthworms, but the grass beside it is almost empty. You stop to look for clues.",instincts:["Compare the ground on both sides","Watch where the worms move","Look up why worms surface after rain"],consequences:["The edge of the grass is still soaked with water.","Some worms move toward shade rather than back into the soil.","You find several explanations involving moisture and movement."],reflectionNote:"What would help you distinguish those explanations?"} : null;
  const fallback=alternate||{scene:scene||example.scene,instincts:instincts||example.instincts,reflectionNote:"",consequences:example.reflectionNotes};
  // For a non-AI replay, deal an unused built-in encounter instead of repeating the same card.
  const alternative=REPLAY_SCENES[id];
  const played=userId?allHistory(userId):[];
  const previouslySeen=played.some(x=>x.scene===fallback.scene);
  const alternativeSeen=alternative&&played.some(x=>x.scene===alternative[0]);
  const defaultScene=round>0&&previouslySeen&&alternative&&!alternativeSeen?{scene:alternative[0],instincts:alternative[1],consequences:alternative[2],reflectionNote:""}:fallback;
  const stored=userId&&getProgressUserId()===userId?readStore(scoped(HISTORY,userId),{})?.[key]:null;
  const obsoleteCommunity=Boolean(stored&&!stored.ai&&!stored.reaction&&["A free swap table has plenty of items but few visitors stop to browse.","A neighborhood starts a free tool-sharing group. People are offering tools, but others keep buying the same ones because they don't know what's available. Someone wants to change that.","Two explanations are offered for why a familiar object stopped working. Neither has been checked yet.","You see a simple movement demonstrated three different ways. Each version has a different rhythm and purpose.","A familiar sound changes when you move across a room. You have a chance to find out what changed.","Two people describe the same strange incident in completely different ways. You could turn it into a short account.","A calendar app keeps showing an event at the wrong local time. Someone wants to understand what happened.","A neighbor has found three pages about a service but cannot tell which one applies. You have time to help them make sense of it.","A shared noticeboard has requests for help, offers, and events tangled together. Someone wants to make it more useful."].includes(stored.scene));
  const current=obsoleteCommunity?defaultScene:stored||defaultScene;
  const [localReaction,setLocalReaction]=useState("");
  const [own,setOwn]=useState("");
  const [second,setSecond]=useState("");
  const [saving,setSaving]=useState(false);
  const [saveStatus,setSaveStatus]=useState("");
  const ownText=stored?.ownText??own;
  const secondChoice=stored?.secondChoice??second;
  const [customNext,setCustomNext]=useState("");
  const nextText=stored?.customNext??customNext;
  const actualNext=secondChoice==="Something else"?nextText.trim():secondChoice;
  const reaction=stored?.reaction??savedReaction??localReaction;
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [topic,setTopic]=useState("");
  const [expanded,setExpanded]=useState(false);
  const [consent,setConsent]=useState(()=>{try{return Boolean(userId&&localStorage.getItem(consentKey(userId))==="yes");}catch{return false;}});
  const [attempted,setAttempted]=useState("");
  useEffect(()=>{setSaveStatus("");setError("");},[key]);
  const aiAvailable=Boolean(USE_SUPABASE&&userId);
  const ready=Boolean(userId&&sync!=="loading"&&sync!=="idle");
  useEffect(()=>{const refresh=()=>{try{setConsent(Boolean(userId&&localStorage.getItem(consentKey(userId))==="yes"));}catch{setConsent(false);}};refresh();window.addEventListener("entrepalooza:ai-consent",refresh);return()=>window.removeEventListener("entrepalooza:ai-consent",refresh);},[userId]);
  function accept(){
    try{localStorage.setItem(consentKey(userId),"yes");}catch{}
    setConsent(true);window.dispatchEvent(new Event("entrepalooza:ai-consent"));
  }
  function install(value,reacted=""){
    remember(userId,key,{...value,id,source,round,reaction:reacted});
  }
  async function fresh(nextTopic=settings?.topic||""){
    if(!aiAvailable||!ready||busy||!consent)return;
    const requestUser=userId;
    setBusy(true);setError("");setAttempted(key);
    try{
      const result=await generateScene(requestUser,key,title,id,nextTopic,answers);
      if(getProgressUserId()!==requestUser)return;
      // Never overwrite a reaction or an already generated scene on a background response.
      const latest=readStore(scoped(HISTORY,requestUser),{})?.[key];
      if(latest?.reaction||latest?.ai)return;
      if(latest)remember(requestUser,key+":earlier",latest);
      install({...result,ai:true});
      setExpanded(false);
    }catch{if(getProgressUserId()===requestUser)setError("A fresh scene couldn't load. You can try again or use this example.");}
    finally{setBusy(false);}
  }
  // A scene is recorded even if it was opened and skipped. Existing answers are preserved.
  useEffect(()=>{
    if(!ready||(stored&&!obsoleteCommunity))return;
    if(aiAvailable&&settings?.enabled&&consent&&!savedReaction&&attempted!==key)return;
    if(busy)return; // generate first, rather than recording a scene not displayed
    install(defaultScene,savedReaction||"");
  },[ready,key,stored,settings?.enabled,consent,savedReaction,attempted,busy,obsoleteCommunity]);
  useEffect(()=>{
    if(aiAvailable&&ready&&consent&&settings?.enabled&&!stored&&!reaction&&!busy&&attempted!==key)fresh();
  },[ready,consent,settings?.enabled,key,stored?.ai,reaction,busy,attempted]);
  const setReaction=next=>{
    if(userId)install({...current,ownText:"",secondChoice:"",customNext:""},next);
    setOwn("");setSecond("");setCustomNext("");setSaveStatus("");
    if(onReaction)onReaction(next);else setLocalReaction(next);
  };

  const chosen=current.instincts.indexOf(reaction);
  const reveal = !current.ai && current.scene===example.scene ? example.reflectionNotes[chosen] : current.consequences?.[chosen];
  const variantKey=current.scene===REPLAY_SCENES[id]?.[0]?id:current.scene.startsWith("On a walk, you find a patch of bare ground")?"holes":current.scene.startsWith("After a rainstorm, a sidewalk")?"worms":null;
  const fork = current.twists?.[chosen] || (chosen>=0 ? current.scene===example.scene ? BRANCH_FORKS[id]?.[chosen] : VARIANT_FORKS[variantKey]?.[chosen] : null);
  const chat=()=>{
    const action=reaction===OTHER?ownText.trim():reaction;
    const secondReveal=fork?.outcomes?.[fork.options.indexOf(secondChoice)];
    const draft=["I'd like to keep exploring this fictional situation:",current.scene,action?"What I wanted to do: "+action:"",reveal?"What I found: "+reveal:"",actualNext?"What I'd try next: "+actualNext:"",secondReveal?"What happened next: "+secondReveal:"","Continue the exploration with me. If I suggest an action, show me what I discover in this fictional situation."].filter(Boolean).join("\n\n");
    window.dispatchEvent(new CustomEvent("entrepalooza:companion",{detail:{intent:"curiosity",draft}}));
  };
  const updateExtra=(patch)=>{if(userId)install({...current,...patch},reaction);};
  async function keepSpark(){
    if(!userId||saving||!reaction||(reaction===OTHER&&!ownText.trim()))return;
    setSaving(true);setSaveStatus("");
    try{
      const sparkKey=key;
      const records=await listAllDiscoveryRecords();
      if(getProgressUserId()!==userId)return;
      const previous=records.find(r=>r.source?.spark_key===sparkKey);
      const fields={title,body:reaction===OTHER?"In an imagined situation, I noticed: "+ownText.trim():"In an imagined situation, I was drawn to: "+reaction+(actualNext?". Next I wanted to: "+actualNext:""),context:{happened:"Fictional curiosity scene: "+current.scene,meaning:"My imagined reaction: "+(reaction===OTHER?ownText:reaction)+(actualNext?" | Next: "+actualNext:"")},source:{type:"curiosity_scene",label:"Curiosity scene",scene_id:id,spark_key:sparkKey}};
      if(previous)await updateDiscoveryConfirmed(previous.id,fields);else await createDiscoveryConfirmed(fields);
      if(getProgressUserId()===userId)setSaveStatus("Kept in your Discovery Record.");
    }catch{setSaveStatus("Couldn't save just yet. Try again.");}
    finally{setSaving(false);}
  }
  const loading=busy||(aiAvailable&&ready&&consent&&settings?.enabled&&!stored&&!reaction&&attempted!==key);
  useEffect(()=>{onScene?.(loading?null:current);},[current.scene,stored?.reaction,loading]);
  return <div className="mt-3 min-w-0 space-y-3 rounded-xl bg-secondary/60 p-4 break-words">
    {loading?<p role="status" className="text-sm text-muted-foreground">Preparing a fresh situation for you…</p>:<>
      <p className="text-[14px] font-semibold text-accent-ink">{current.ai?"Imagine this · AI-generated":"Imagine this"}</p>
      <p className="text-[16px] leading-relaxed text-foreground">{current.scene}</p>
      <p className="text-[15px] font-medium">What would you try first?</p>
      <div role="group" aria-label="Possible reactions" className="grid gap-2">
        {[...current.instincts,OTHER].map(choice=><button key={choice} type="button" aria-pressed={reaction===choice} onClick={()=>setReaction(reaction===choice?"":choice)} className={`min-h-[44px] rounded-lg border p-3 text-left text-[15px] break-words ${reaction===choice?"border-accent-ink bg-accent-ink text-primary-foreground":"border-input bg-card hover:bg-muted"}`}>{choice}</button>)}
      </div>
      {reaction===OTHER?<label className="block text-sm font-medium">What caught your attention instead?<input className="mt-1 w-full rounded-lg border bg-card px-3 py-2 text-[16px]" value={ownText} maxLength={250} onChange={e=>{setOwn(e.target.value);updateExtra({ownText:e.target.value});setSaveStatus("");}} /></label>:chosen>=0?<div className="space-y-3 rounded-lg border border-border bg-card p-3">
        <p className="font-semibold text-accent-ink">Here's what you discover</p>
        <p role="status" className="text-[15px] leading-relaxed">{reveal}</p>
        {fork?<div className="space-y-2"><p className="text-sm font-medium">{fork.prompt}</p><div className="grid gap-2">{[...fork.options,"Something else"].map((option,i)=><button key={option} type="button" aria-pressed={secondChoice===option} className={`rounded-lg border p-2 min-h-[44px] text-left text-sm ${secondChoice===option?"border-accent-ink bg-secondary":"border-input"}`} onClick={()=>{const next=secondChoice===option?"":option;setSecond(next);setCustomNext("");updateExtra({secondChoice:next,customNext:""});setSaveStatus("");}}>{option}</button>)}</div>{secondChoice==="Something else"?<label className="block text-sm">What would you do instead?<input className="mt-1 w-full rounded-lg border bg-card px-3 py-2 text-[16px]" value={nextText} maxLength={250} onChange={e=>{setCustomNext(e.target.value);updateExtra({customNext:e.target.value});setSaveStatus("");}}/></label>:fork.options.includes(secondChoice)?<p className="text-sm text-muted-foreground">{fork.outcomes[fork.options.indexOf(secondChoice)]}</p>:null}</div>:null}
      </div>:null}
      {reaction&&userId?<div className="space-y-1"><button type="button" disabled={saving||saveStatus==="Kept in your Discovery Record."||(reaction===OTHER&&!ownText.trim())} onClick={keepSpark} className="rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-50">{saving?"Keeping…":saveStatus==="Kept in your Discovery Record."?"Spark kept":"Keep this spark"}</button>{saveStatus?<p role="status" className="text-sm">{saveStatus}</p>:null}</div>:null}
      <button type="button" onClick={chat} className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-input bg-card px-4 text-[15px] font-medium hover:bg-muted"><MessageCircle className="h-4 w-4" aria-hidden="true"/> Explore in chat</button>
    </>}
    {onNext?<button type="button" onClick={onNext} disabled={saving||loading} className="min-h-[44px] rounded-lg border px-4 py-2 text-sm font-medium">Try another scene</button>:null}
    {aiAvailable?<div className="space-y-2 border-t border-border pt-2">
      {!settings?.enabled?<button type="button" className="text-sm text-accent-ink underline" onClick={()=>{setTopic(settings?.topic||"");setExpanded(x=>!x)}}>{expanded?"Close":"Make my scenes personal"}</button>:<div className="flex flex-wrap gap-x-4 gap-y-1 text-sm"><button type="button" className="text-accent-ink underline" onClick={()=>{setTopic(settings?.topic||"");setExpanded(x=>!x)}}>Scene preferences</button>{!reaction&&!current.ai&&!loading?<button type="button" className="text-accent-ink underline" onClick={()=>fresh()}>Try a fresh example</button>:null}</div>}
      {expanded?<div className="space-y-2">
        <label className="block text-sm">What are you curious about? (optional)<input value={topic} onChange={e=>setTopic(e.target.value)} maxLength={300} className="mt-1 w-full rounded-lg border bg-card p-2 text-[16px]" placeholder="A general interest, like gardening or design"/></label>
        <p className="text-xs text-muted-foreground">Gemini uses your chosen topic, earlier fictional scenes and the options you tapped to make new scenes. It won't receive your journal or private notes. Your scene history stays with your account.</p>
        {!consent?<label className="flex items-start gap-2 text-xs"><input type="checkbox" checked={consent} onChange={e=>{if(e.target.checked)accept();}}/><span>I’m 18 or older. I’ll use non-personal, non-confidential examples. Google Gemini may use what I send to improve its services. <a href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noreferrer" className="underline">Data terms</a></span></label>:null}
        <button type="button" disabled={!ready||!consent||busy} className="rounded-lg bg-primary px-3 py-2 text-sm text-primary-foreground disabled:opacity-50" onClick={()=>{writeStore(SETTINGS,{enabled:true,topic:topic.trim()});setExpanded(false);if(!reaction&&!current.ai)fresh(topic.trim());}}>Use personalized scenes</button>
        {settings?.enabled?<button type="button" className="ml-3 text-sm underline" onClick={()=>{writeStore(SETTINGS,{enabled:false,topic:settings.topic||""});setExpanded(false);}}>Turn off for new scenes</button>:null}
      </div>:null}
      {error?<p role="status" className="text-sm text-muted-foreground">{error}</p>:null}
    </div>:null}
  </div>;
}
