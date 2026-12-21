/*
 * Houstillion prompt bank.
 *
 * Each prompt has:
 *   id      unique key
 *   q       the question shown to players
 *   people  true if players may answer with a last name alone (when it is unique in the list)
 *   strip   optional words ignored when matching ("bayou", "park", ...), so "Brays" matches "Brays Bayou"
 *   tiers   answers grouped by points. Higher = rarer.
 *           10 = everyone says it, 30 = common, 60 = solid local, 85 = deep cut, 100 = Houstillion
 *
 * An answer string is "Canonical Name|alias|alias". Matching ignores case, accents,
 * punctuation, spaces and a leading "the", and forgives small typos.
 *
 * Rarity tiers are hand-estimated. See README for how to re-rank them with real data.
 */
window.HOUSTILLION_PROMPTS = [
  {
    id: "bayous",
    q: "Name a Houston bayou",
    strip: ["bayou"],
    tiers: {
      10: ["Buffalo Bayou"],
      30: ["Brays Bayou", "White Oak Bayou"],
      60: ["Sims Bayou", "Greens Bayou"],
      85: ["Hunting Bayou", "Halls Bayou", "Garners Bayou"],
      100: ["Little White Oak Bayou", "Keegans Bayou", "Carpenters Bayou", "Vince Bayou"],
    },
  },
  {
    id: "neighborhoods",
    q: "Name a Houston neighborhood",
    tiers: {
      10: ["Montrose", "The Heights|Houston Heights|Heights", "Midtown", "Downtown"],
      30: ["River Oaks", "Third Ward|3rd Ward", "Fifth Ward|5th Ward", "Rice Village|The Village", "Uptown|Galleria", "EaDo|East Downtown"],
      60: ["Second Ward|2nd Ward", "Gulfton", "Meyerland", "Sharpstown", "Acres Homes", "Alief", "Kingwood", "Clear Lake", "Memorial"],
      85: ["Kashmere Gardens", "Magnolia Park", "Independence Heights", "Sunnyside", "Garden Oaks", "Oak Forest", "Freedmen's Town|Freedmens Town|Fourth Ward|4th Ward", "Westbury", "Braeswood", "Museum Park", "Near Northside", "Timbergrove", "Lazybrook"],
      100: ["Lindale Park", "Pleasantville", "Denver Harbor", "Idylwood", "Cottage Grove", "Settegast", "Trinity Gardens", "Riverside Terrace", "Glenbrook Valley"],
    },
  },
  {
    id: "freeways",
    q: "Name a Houston-area freeway, tollway or loop",
    tiers: {
      10: ["I-10|Interstate 10|10|Katy Freeway|East Freeway", "I-45|Interstate 45|45|Gulf Freeway|North Freeway", "Loop 610|610|I-610|The Loop|Loop", "Beltway 8|Beltway|Sam Houston Tollway|Sam Houston Parkway|8"],
      30: ["I-69|US 59|59|Southwest Freeway|Eastex Freeway|69", "US 290|290|Northwest Freeway", "SH 288|288|South Freeway", "Grand Parkway|SH 99|99"],
      60: ["Hardy Toll Road|Hardy", "Westpark Tollway|Westpark", "SH 249|249|Tomball Parkway", "SH 225|225|La Porte Freeway|Pasadena Freeway", "SH 6|Highway 6|6"],
      85: ["Fort Bend Parkway|Fort Bend Toll Road", "Crosby Freeway|US 90|90", "SH 146|146", "FM 1960|1960", "SH 35|35"],
      100: ["Spur 527|527", "Spur 330|330", "SH 242|242"],
    },
  },
  {
    id: "rockets",
    q: "Name a Houston Rocket (past or present)",
    people: true,
    tiers: {
      10: ["Hakeem Olajuwon|Hakeem|The Dream", "James Harden", "Yao Ming|Yao"],
      30: ["Clyde Drexler", "Tracy McGrady|T-Mac|TMac", "Alperen Sengun|Alperen Şengün", "Jalen Green", "Chris Paul|CP3", "Dwight Howard", "Charles Barkley", "Kevin Durant|KD", "Russell Westbrook"],
      60: ["Moses Malone", "Calvin Murphy", "Rudy Tomjanovich|Rudy T", "Elvin Hayes", "Robert Horry", "Kenny Smith", "Steve Francis", "Fred VanVleet", "Amen Thompson", "Jabari Smith Jr", "Dikembe Mutombo", "Scottie Pippen", "Ralph Sampson", "Clint Capela", "Eric Gordon", "Jeremy Lin", "Carmelo Anthony", "Dillon Brooks", "Steven Adams"],
      85: ["Sam Cassell", "Vernon Maxwell", "Otis Thorpe", "Shane Battier", "Luis Scola", "Mario Elie", "Cuttino Mobley", "Tari Eason", "Kyle Lowry", "Patrick Beverley", "PJ Tucker|P.J. Tucker", "Trevor Ariza"],
      100: ["Carl Landry", "Chuck Hayes", "Matt Bullard", "Zhou Qi", "Aaron Brooks"],
    },
  },
  {
    id: "astros",
    q: "Name a Houston Astro (past or present)",
    people: true,
    tiers: {
      10: ["Jose Altuve|Altuve", "Jeff Bagwell", "Craig Biggio", "Nolan Ryan", "Justin Verlander", "Alex Bregman"],
      30: ["Carlos Correa", "George Springer", "Yordan Alvarez", "Kyle Tucker", "Lance Berkman", "Roy Oswalt", "Roger Clemens", "Gerrit Cole", "Jeremy Pena|Jeremy Peña"],
      60: ["Andy Pettitte", "Billy Wagner", "Dallas Keuchel", "Framber Valdez", "Josh Hader", "Joe Morgan", "Hunter Pence", "Brad Lidge", "Lance McCullers Jr", "Yuli Gurriel|Yulieski Gurriel"],
      85: ["Mike Scott", "JR Richard|J.R. Richard", "Jose Cruz", "Cesar Cedeno|César Cedeño", "Brad Ausmus", "Ken Caminiti", "Carlos Lee", "Martin Maldonado|Martín Maldonado", "Michael Brantley", "Chas McCormick", "Hunter Brown"],
      100: ["Morgan Ensberg", "Jason Castro", "Larry Dierker", "Don Wilson", "Shane Reynolds"],
    },
  },
  {
    id: "texans",
    q: "Name a Houston Texan (past or present)",
    people: true,
    tiers: {
      10: ["JJ Watt|J.J. Watt", "CJ Stroud|C.J. Stroud", "DeAndre Hopkins|Nuk", "Andre Johnson"],
      30: ["Deshaun Watson", "Arian Foster", "David Carr", "Matt Schaub", "Will Anderson Jr", "Nico Collins", "Jadeveon Clowney"],
      60: ["Brian Cushing", "Mario Williams", "Duane Brown", "Tank Dell", "Laremy Tunsil", "Derek Stingley Jr", "Joe Mixon", "Danielle Hunter", "Stefon Diggs"],
      85: ["Owen Daniels", "Kevin Walter", "Dunta Robinson", "Whitney Mercilus", "Johnathan Joseph", "Ryan Fitzpatrick", "Brock Osweiler", "Case Keenum", "TJ Yates|T.J. Yates", "Dameon Pierce", "Lamar Miller", "Jacoby Jones"],
      100: ["Danieal Manning", "Kris Brown", "Shane Lechler", "Ben Tate"],
    },
  },
  {
    id: "mayors",
    q: "Name a mayor of Houston",
    people: true,
    tiers: {
      10: ["John Whitmire", "Sylvester Turner"],
      30: ["Annise Parker"],
      60: ["Bill White", "Lee P. Brown|Lee Brown", "Bob Lanier", "Kathy Whitmire"],
      85: ["Louie Welch", "Jim McConn", "Fred Hofheinz", "Oscar Holcombe"],
      100: ["Roy Hofheinz", "Lewis Cutrer", "Neal Pickett", "Otis Massey"],
    },
  },
  {
    id: "museums",
    q: "Name a Houston museum",
    tiers: {
      10: ["Museum of Fine Arts|MFAH|MFA|Museum of Fine Arts Houston", "Houston Museum of Natural Science|HMNS|Natural Science Museum", "Space Center Houston|Space Center"],
      30: ["Children's Museum Houston|Childrens Museum", "Menil Collection|The Menil|Menil", "Contemporary Arts Museum|CAMH", "Holocaust Museum Houston|Holocaust Museum"],
      60: ["Buffalo Soldiers National Museum|Buffalo Soldiers Museum", "The Health Museum|Health Museum", "National Museum of Funeral History|Funeral Museum", "Bayou Bend", "San Jacinto Museum of History|San Jacinto Museum"],
      85: ["Asia Society Texas|Asia Society", "Houston Center for Contemporary Craft", "Lawndale Art Center|Lawndale", "Art Car Museum", "Rienzi", "Cy Twombly Gallery", "The Orange Show|Orange Show", "Moody Center for the Arts|Moody Center"],
      100: ["Houston Fire Museum|Fire Museum", "Station Museum", "Houston Maritime Museum|Maritime Museum"],
    },
  },
  {
    id: "rappers",
    q: "Name a rapper from Houston or its scene",
    people: true,
    tiers: {
      10: ["Travis Scott", "Megan Thee Stallion|Megan the Stallion|Meg"],
      30: ["Paul Wall", "Bun B", "Slim Thug", "Mike Jones", "DJ Screw", "Chamillionaire", "Pimp C", "Scarface", "Don Toliver"],
      60: ["Lil Keke", "Fat Pat", "Z-Ro|Zro", "Trae tha Truth|Trae the Truth|Trae", "Lil Flip", "That Mexican OT"],
      85: ["Big Hawk", "Willie D", "Bushwick Bill", "Big Moe", "Lil Troy", "Kirko Bangz", "Riff Raff|RiFF RAFF", "Sauce Walka", "Maxo Kream", "Tobe Nwigwe", "BeatKing|Beat King", "ESG|E.S.G."],
      100: ["Lil O", "Big Pokey", "Big Mello"],
    },
  },
  {
    id: "companies",
    q: "Name a company headquartered (now or once) in the Houston area",
    tiers: {
      10: ["ExxonMobil|Exxon", "ConocoPhillips|Conoco", "Shell|Shell Oil"],
      30: ["Phillips 66", "Sysco", "Hewlett Packard Enterprise|HPE", "Waste Management|WM", "Kinder Morgan", "Halliburton", "Baker Hughes", "Occidental|Oxy", "Gallery Furniture", "Enron", "Chevron"],
      60: ["EOG Resources|EOG", "Academy Sports|Academy", "Landry's|Landrys", "CenterPoint Energy|CenterPoint", "Luby's|Lubys", "Pappas Restaurants|Pappas", "Compaq", "Continental Airlines|Continental"],
      85: ["Group 1 Automotive|Group 1", "Quanta Services|Quanta", "Cheniere Energy|Cheniere", "Enterprise Products|Enterprise Products Partners", "Goode Company", "Fiesta Mart|Fiesta", "James Coney Island"],
      100: [],
    },
  },
  {
    id: "venues",
    q: "Name a Houston sports venue (past or present)",
    tiers: {
      10: ["Daikin Park|Minute Maid Park|Enron Field|Astros Field", "NRG Stadium|Reliant Stadium", "Toyota Center", "Astrodome|The Dome"],
      30: ["Shell Energy Stadium|BBVA Stadium|PNC Stadium", "TDECU Stadium"],
      60: ["Fertitta Center", "Rice Stadium", "The Summit|Compaq Center"],
      85: ["Sam Houston Race Park", "Houston Raceway Park", "Constellation Field", "Hofheinz Pavilion", "Robertson Stadium|Jeppesen Stadium"],
      100: ["Delmar Stadium", "Reckling Park", "Tudor Fieldhouse", "Colt Stadium", "Schroeder Park"],
    },
  },
  {
    id: "colleges",
    q: "Name a Houston-area college or university",
    tiers: {
      10: ["University of Houston|UH|U of H", "Rice University|Rice"],
      30: ["Texas Southern University|Texas Southern|TSU", "Houston Community College|HCC", "Lone Star College"],
      60: ["University of St. Thomas|St Thomas|UST", "Houston Christian University|Houston Baptist University|HCU|HBU", "Prairie View A&M|Prairie View|PVAMU", "University of Houston-Clear Lake|UHCL|UH Clear Lake", "University of Houston-Downtown|UHD|UH Downtown", "San Jacinto College|San Jac", "Baylor College of Medicine|BCM"],
      85: ["UTHealth Houston|UTHealth|UT Health", "South Texas College of Law|STCL", "University of Houston-Victoria|UHV"],
      100: ["College of Biblical Studies", "Houston Graduate School of Theology"],
    },
  },
  {
    id: "parks",
    q: "Name a Houston park",
    strip: ["park"],
    tiers: {
      10: ["Hermann Park", "Memorial Park", "Discovery Green"],
      30: ["Buffalo Bayou Park", "Eleanor Tinsley Park", "Emancipation Park"],
      60: ["Market Square Park", "MacGregor Park", "Levy Park", "Houston Arboretum|Arboretum", "Terry Hershey Park", "Bear Creek Park|Bear Creek Pioneers Park"],
      85: ["George Bush Park", "Cullen Park", "Mason Park", "Stude Park", "Keith-Wiess Park", "Sesquicentennial Park", "Japanese Garden", "McGovern Centennial Gardens", "Woodland Park"],
      100: ["Smither Park", "Gragg Park", "Mandell Park", "Tom Bass Park|Tom Bass Regional Park"],
    },
  },
  {
    id: "famous",
    q: "Name a famous person born or raised in the Houston area",
    people: true,
    tiers: {
      10: ["Beyonce|Beyoncé|Beyonce Knowles", "Simone Biles", "Lizzo", "Travis Scott", "Megan Thee Stallion|Megan the Stallion"],
      30: ["Jim Parsons", "Hilary Duff", "Kelly Rowland", "Solange|Solange Knowles", "Patrick Swayze", "Jennifer Garner", "Wes Anderson", "Richard Linklater", "Kenny Rogers", "George Foreman", "Renee Zellweger|Renée Zellweger", "Dennis Quaid", "Howard Hughes"],
      60: ["Shelley Duvall", "Lyle Lovett", "Randy Quaid", "Jaclyn Smith", "Matt Bomer", "Phylicia Rashad", "Debbie Allen", "Billy Gibbons", "Barbara Jordan"],
      85: ["Tommy Tune", "Bill Hicks"],
      100: [],
    },
  },
  {
    id: "suburbs",
    q: "Name a city or town in the Houston area (not Houston)",
    tiers: {
      10: ["Katy", "Sugar Land", "The Woodlands|Woodlands", "Pearland", "Pasadena"],
      30: ["Spring", "Cypress", "Humble", "Baytown", "League City", "Friendswood", "Missouri City", "Conroe", "Bellaire"],
      60: ["Richmond", "Rosenberg", "Tomball", "West University Place|West U|West University", "Stafford", "Seabrook", "Kemah", "La Porte", "Deer Park", "Fulshear", "Webster", "Dickinson", "Alvin", "Channelview"],
      85: ["Galena Park", "Jacinto City", "Jersey Village", "Bunker Hill Village", "Hedwig Village", "Piney Point Village", "Spring Valley Village", "Hunters Creek Village", "Nassau Bay", "Manvel", "Brookshire", "Waller", "Crosby"],
      100: ["Hilshire Village", "Taylor Lake Village", "El Lago", "Shoreacres", "Morgan's Point|Morgans Point", "Hockley", "Huffman"],
    },
  },
  {
    id: "hospitals",
    q: "Name a Houston hospital or health system",
    tiers: {
      10: ["Texas Children's Hospital|Texas Childrens|Texas Children's", "MD Anderson|MD Anderson Cancer Center", "Houston Methodist|Methodist", "Memorial Hermann"],
      30: ["Ben Taub|Ben Taub Hospital", "Baylor St. Luke's|St Lukes|Baylor St Lukes Medical Center"],
      60: ["Michael E. DeBakey VA|DeBakey VA|VA Hospital", "LBJ Hospital|Lyndon B. Johnson Hospital", "HCA Houston Healthcare|HCA", "Kelsey-Seybold|Kelsey Seybold", "St. Joseph Medical Center|St Joseph"],
      85: ["TIRR Memorial Hermann|TIRR", "Woman's Hospital of Texas|Womans Hospital"],
      100: [],
    },
  },
  {
    id: "streets",
    q: "Name a Houston street",
    strip: ["street", "st", "avenue", "ave", "boulevard", "blvd", "road", "rd", "drive", "dr", "lane", "ln"],
    tiers: {
      10: ["Westheimer", "Main Street"],
      30: ["Richmond Avenue", "Kirby Drive", "Montrose Boulevard", "Washington Avenue", "Bellaire Boulevard", "Shepherd Drive", "Memorial Drive"],
      60: ["Durham Drive", "Holcombe Boulevard", "Fannin Street", "Bissonnet Street", "Alabama Street", "Waugh Drive", "Hillcroft Avenue", "Gessner Road", "Fondren Road", "Telephone Road", "Navigation Boulevard", "Airline Drive", "Yale Street", "Heights Boulevard", "Chimney Rock Road", "San Felipe Street", "Post Oak Boulevard", "Woodway Drive"],
      85: ["Dunlavy Street", "Taft Street", "Harrisburg Boulevard", "Lyons Avenue", "Studewood Street", "Almeda Road", "Cullen Boulevard", "Scott Street", "Old Spanish Trail|OST", "Wayside Drive", "Antoine Drive", "Blalock Road", "Voss Road"],
      100: ["Emancipation Avenue|Dowling Street", "Mykawa Road", "Wirt Road"],
    },
  },
  {
    id: "storms",
    q: "Name a hurricane or tropical storm that hit the Houston area",
    strip: ["hurricane", "tropical storm", "storm", "ts"],
    tiers: {
      10: ["Hurricane Harvey", "Hurricane Ike"],
      30: ["Tropical Storm Allison", "Hurricane Beryl", "Hurricane Rita"],
      60: ["Hurricane Alicia", "1900 Galveston Hurricane|Galveston Hurricane|Great Galveston Hurricane|1900", "Tropical Storm Imelda"],
      85: ["Hurricane Carla", "Hurricane Nicholas"],
      100: ["Tropical Storm Claudette", "Hurricane Jerry", "Tropical Storm Frances", "Hurricane Humberto"],
    },
  },
  {
    id: "nasa",
    q: "Name a NASA human spaceflight program or vehicle (Houston, we have one)",
    tiers: {
      10: ["Apollo", "Space Shuttle|Shuttle", "International Space Station|ISS|Space Station"],
      30: ["Gemini|Project Gemini", "Mercury|Project Mercury", "Artemis"],
      60: ["Skylab", "Orion"],
      85: ["Apollo-Soyuz|Apollo Soyuz Test Project|ASTP", "Commercial Crew|Commercial Crew Program", "Shuttle-Mir|Shuttle Mir"],
      100: [],
    },
  },
  {
    id: "airports",
    q: "Name a Houston-area airport",
    strip: ["airport", "regional", "international", "field", "memorial", "municipal"],
    tiers: {
      10: ["George Bush Intercontinental|IAH|Bush Intercontinental|Bush", "William P. Hobby|Hobby|HOU"],
      30: ["Ellington Field|Ellington|Ellington Airport"],
      60: ["Sugar Land Regional Airport|Sugar Land"],
      85: ["David Wayne Hooks Memorial Airport|Hooks|David Wayne Hooks", "Pearland Regional Airport|Pearland", "West Houston Airport|West Houston", "Houston Executive Airport|Houston Executive", "Conroe-North Houston Regional Airport|Conroe|Lone Star Executive"],
      100: ["Baytown Airport|Baytown", "La Porte Municipal Airport|La Porte"],
    },
  },
];
