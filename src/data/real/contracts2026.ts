/* Real contracts for 2026/27, compiled in November 2026 from public sources by scripts/contracts (see its README):
   - Wages, yearly bonuses and contract ends: SalaryLeaks club salary tables (salaryleaks.com/football), which compile
     figures from published reports (journalists such as David Ornstein, Matt Law, Sami Mokbel; club wage bills in UEFA's
     financial reports). Weekly base wage, gross; bonus is the yearly sum on top. Pounds and dollars converted at
     SalaryLeaks' rates (1 GBP = 1.1975 EUR, 1 GBP = 1.3122 USD). A player SalaryLeaks lists at another club than these
     squads was left out; a loanee listed at his loan club gets that money but no end year (it may be the loan's).
   - Contract ends where SalaryLeaks has none (Brazil, Argentina, Mexico, Belgium and others), and release clauses: the
     player's Wikipedia article in English or the club's language, in the section about his current club.
   Players whose name another player shares are left out. Anyone not listed keeps the game's estimate (from ability and
   club). It may contain mistakes. Generated below the CONTRACTS line: edit the scripts, not the list. */

/** State-backed clubs whose owners carry the wage bill, euros a week booked as sponsorship: Saudi Arabia's PIF clubs
    (Al-Hilal, Al-Nassr, Al-Ittihad, Al-Ahli) and Aramco's Al-Qadsiah, enough to keep their real wages at 80% of income. */
export const OWNER_FUNDING: Record<string, number> = {
  'ksa-hilal': 5_040_000, 'ksa-nassr': 6_990_000, 'ksa-ittihad': 270_000, 'ksa-ahli': 1_150_000, 'ksa-qadsiah': 750_000,
};

/** [player, weekly base wage in euros, the year the contract ends (in June), yearly bonus in euros, release clause in euros]; null where unknown. */
export type Contract = [string, number | null, number | null, (number | null)?, (number | null)?];
export const CONTRACTS: Contract[] = [
  // arg-boca
  ['Edinson Cavani', null, 2027], ['Dylan Gorosito', null, 2029], ['Facundo Herrera', null, 2029],
  // arg-central
  ['Ángel Di María', null, 2027],
  // arg-estudiantes
  ['Fernando Muslera', null, 2027], ['Guido Carrillo', null, 2027], ['Joaquín Tobio Burgos', null, 2027],
  // arg-river
  ['Aníbal Moreno', null, 2029], ['Gonzalo Montiel', null, 2029], ['Agustín Ruberto', null, 2028],
  // bel-anderlecht
  ['Colin Coosemans', null, 2027], ['Ali Maamar', null, 2028], ['Tristan Degreef', null, 2028],
  // bel-brugge
  ['Brandon Mechele', null, 2027], ['Joel Ordóñez', null, 2029], ['Hans Vanaken', null, 2027], ['Hugo Vetlesen', null, 2027],
  ['Nicolò Tresoldi', null, 2029],
  // bel-genk
  ['Noah Adedeji-Sternberg', null, 2027],
  // bel-gent
  ['Momodou Sonko', null, 2028], ['Tibe De Vlieger', null, 2027], ['Abdul Ayinde', null, 2027],
  // bel-lommel
  ['Don-Angelo Konadu', null, 2028],
  // bel-usg
  ['Kevin Mac Allister', null, 2027], ['Anouar Ait El Hadj', null, 2028], ['Massiré Sylla', null, 2030], ['Dylan Aquino', null, 2029],
  // bra-atleticomg
  ['Fred', null, 2030], ['Gustavo Scarpa', null, 2028], ['Vitão', null, 2028], ['Cauã Soares', null, 2027],
  // bra-bahia
  ['Ruan Pablo', null, 2027, null, 200000000],
  // bra-botafogo
  ['Arthur Cabral', null, 2029],
  // bra-corinthians
  ['Rodrigo Garro', null, 2028], ['Yuri Alberto', null, 2030], ['Breno Bidon', null, 2029, null, 100000000], ['Dieguinho', null, 2030],
  ['Gui Negão', null, 2030],
  // bra-cruzeiro
  ['Gabriel Pec', null, 2031], ['Keny Arroyo', null, 2030], ['Otávio Costa', null, 2029], ['Zé Lucas', null, 2031],
  // bra-flamengo
  ['Lucas Paquetá', null, 2031], ['Agustín Rossi', null, 2028], ['Léo Pereira', null, 2028], ['Alex Sandro', null, 2027],
  ['Giorgian De Arrascaeta', null, 2027], ['Samuel Lino', null, 2029], ['Pedro', null, 2028], ['Bruno Henrique', null, 2028],
  // bra-fluminense
  ['Hulk', null, 2028], ['Fábio', null, 2028], ['Thiago Silva', null, 2028],
  // bra-gremio
  ['Martin Braithwaite', null, 2028], ['Weverton', null, 2029], ['Pedro Gabriel', null, 2029],
  // bra-internacional
  ['Guillermo Maripán', null, 2029], ['João Bezerra', null, 2030], ['Benjamin Arhin', null, 2028],
  // bra-palmeiras
  ['Andreas Pereira', null, 2029], ['Jhon Arias', null, 2030], ['Alexander Barboza', null, 2029], ['Marlon Freitas', null, 2029],
  ['Gustavo Gómez', null, 2031], ['Vitor Roque', null, 2030], ['José Manuel López', null, 2031], ['Jefté', null, 2030], ['Ramón Sosa', null, 2030],
  ['Arthur Gabriel', null, 2031], ['Larson', null, 2030],
  // bra-santos
  ['Gabriel Brazão', null, 2028], ['Gabriel Bontempo', null, 2028], ['Gustavo Henrique', null, 2031], ['Rafael Gonzaga', null, 2031],
  // bra-saopaulo
  ['Luis Osorio', null, 2030, null, 100000000],
  // bra-vasco
  ['Ramon Rique', null, 2031],
  // eng-arsenal
  ['David Raya', 143700, 2028, 2160000], ['William Saliba', 299400, 2030, 3110000], ['Gabriel Magalhães', 239500, 2029, 4670000],
  ['Jurriën Timber', 107800, 2028, 1800000], ['Riccardo Calafiori', 125700, 2029, 2160000], ['Ben White', 179600, 2028, 3110000],
  ['Declan Rice', 299400, 2028, 3110000], ['Martin Zubimendi', 119800, 2030, 2160000], ['Martin Ødegaard', 263400, 2028, 3110000],
  ['Mikel Merino', 125700, 2028, 2160000], ['Bukayo Saka', 359200, 2030, 4670000], ['Kai Havertz', 329300, 2028, 4670000],
  ['Viktor Gyökeres', 239500, 2030, 4670000], ['Noni Madueke', 119800, 2030, 2160000], ['Myles Lewis-Skelly', 47900, 2030, 370000],
  ['Kepa Arrizabalaga', 89800, 2028, 1400000], ['Ezri Konsa', 179600, 2030, 1560000], ['Illan Meslier', 47900, 2028, 300000],
  ['Bruno Guimarães', 299400, 2031, 3110000], ['Piero Hincapié', 119800, 2029, 2160000], ['Christos Tzolis', 71800, 2031, 1200000],
  ['Eberechi Eze', 209600, 2030, 3110000], ['Cristhian Mosquera', 83800, 2030, 520000], ['Max Dowman', 400, 2027, 120000],
  // eng-astonvilla
  ['Pau Torres', 119800, 2028, 1560000], ['Matty Cash', 119800, 2029, 930000], ['Boubacar Kamara', 179600, 2030, 1560000],
  ['Amadou Onana', 167600, 2029, 1560000], ['John McGinn', 155700, 2028, 2020000], ['Aaron Wan-Bissaka', 119800, null], ['João Gomes', 179600, 2031],
  ['Taylor Harwood-Bellis', 59900, 2031, 1560000], ['Matteo Ruggeri', 99000, 2031, 1560000], ['Leon Goretzka', 179600, 2029, 3950000],
  ['Nicolas Jackson', 155700, 2031, 1200000], ['Marco Bizot', 47900, 2027, 300000], ['Tammy Abraham', 137700, 2030, 2180000],
  ['Brian Madjo', 12000, 2032, 70000], ['Emiliano Buendía', 71800, 2027, 930000], ['Fletcher Boyd', 1800, 2028, 10000],
  ['Ibrahim Mbaye', 59900, 2031, 1560000], ['Johan Manzambi', 95800, 2032, 3110000], ['Alejandro Garnacho', 107800, null],
  // eng-birmingham
  ['Christoph Klarer', 29900, 2029, 390000], ['Tomoki Iwata', 15000, 2027, 190000], ['Jay Stansfield', 15000, 2031, 190000],
  ['Carlos Vicente', 59900, 2029, 780000], ['Marvin Ducksch', 29900, 2028, 390000],
  // eng-bournemouth
  ['Đorđe Petrović', 59900, 2030, 930000], ['Adam Smith', 47900, 2027, 930000], ['Tyler Adams', 71800, 2028, 930000],
  ['Ryan Christie', 83800, 2027, 1310000], ['Marcus Tavernier', 77800, 2029, 810000], ['Justin Kluivert', 95800, 2028, 1000000],
  ['Michele Di Gregorio', 77800, null], ['António Silva', 71800, 2031, 930000], ['Alex Tóth', 41900, 2031, 930000], ['Amine Adli', 83800, 2030, 1310000],
  ['Bafodé Diakité', 71800, 2030, 930000], ['Ben Doak', 41900, 2030, 930000], ['Veljko Milosavljević', 29900, 2030, 310000],
  ['Álvaro Rodríguez', 53900, 2030, 930000],
  // eng-brentford
  ['Caoimhín Kelleher', 41900, 2030, 440000], ['Nathan Collins', 59900, 2029, 370000], ['Sepp van den Berg', 24000, 2029, 250000],
  ['Kristoffer Ajer', 59900, 2030, 930000], ['Aaron Hickey', 83800, 2028, 1310000], ['Michael Kayode', 59900, 2030, 930000],
  ['Mikkel Damsgaard', 89800, 2030, 930000], ['Kevin Schade', 29900, 2028, 230000], ['Keane Lewis-Potter', 59900, 2031, 780000],
  ['Igor Thiago', 89800, 2031, 1560000], ['Jaidon Anthony', 71800, 2030, 930000], ['Callum Wilson', 53900, 2027],
  ['Antoni Milambo', 47900, 2030, 750000], ['Dango Ouattara', 65900, 2030, 860000], ['Jannik Schuster', 41900, 2031, 930000],
  // eng-brighton
  ['Bart Verbruggen', 59900, 2028, 480000], ['Lewis Dunk', 101800, 2027, 1200000], ['Ferdi Kadıoğlu', 104800, 2028, 1630000],
  ['Mats Wieffer', 71800, 2029, 930000], ['Yasin Ayari', 12000, 2027, 140000], ['Kaoru Mitoma', 95800, 2027, 1510000],
  ['Yankuba Minteh', 47900, 2028, 620000], ['Georginio Rutter', 95800, 2028, 930000], ['Pascal Struijk', 89800, 2031, 620000],
  ['Evan Ferguson', null, 2028], ['Pascal Groß', 83800, 2027, 520000], ['Luka Vušković', 53900, 2031, 930000], ['Matt O\'Riley', null, 2029],
  ['Promise David', 47900, 2029, 930000], ['Charalambos Kostoulas', 47900, 2030, 620000], ['Malick Yalcouyé', null, 2029],
  // eng-burnley
  ['Kyle Walker', 89800, 2027, 1170000], ['Hannibal Mejbri', 35900, 2028, 220000], ['Josh Cullen', 65900, 2027, 860000],
  ['Jamie Vardy', 18000, 2027, 620000], ['Andréas Hountondji', 18000, 2028, 230000], ['Reo Hatate', 59900, 2029, 780000],
  ['Armando Broja', 53900, 2030, 700000], ['Bashir Humphreys', 47900, 2030, 750000],
  // eng-charlton
  ['Miles Leaburn', 6900, 2028, 40000], ['Arthur Okonkwo', 11500, 2027, 90000],
  // eng-chelsea
  ['Emiliano Martínez', 209600, 2028, 1560000], ['Morgan Rogers', 209600, 2033, 1560000], ['Danny Welbeck', 71800, 2028, 930000],
  ['Reece James', 239500, 2032, 4670000], ['Malo Gusto', 59900, 2030, 1870000], ['Levi Colwill', 119800, 2029, 3110000],
  ['Wesley Fofana', 239500, 2029, 3110000], ['Moisés Caicedo', 239500, 2033, 4670000], ['Roméo Lavia', 89800, 2030, 3110000],
  ['Cole Palmer', 155700, 2033, 6230000], ['Pedro Neto', 239500, 2032, 1560000], ['João Pedro', 239500, 2032, 1560000],
  ['Jamie Gittens', 125700, 2032, 3110000], ['Maxence Lacroix', 179600, 2032, 1560000], ['Mike Penders', 29900, 2032, 930000],
  ['Valentín Barco', 71800, 2033, 1560000], ['Geovany Quenda', 41900, 2033, 1560000], ['Jorrel Hato', 41900, 2031, 1870000],
  ['Emmanuel Emegha', 59900, 2033, 930000], ['Estêvão Willian', 71800, 2033, 3110000], ['Jordan Henderson', 89800, 2028, 930000],
  ['Marco Palestra', 143700, 2033, 1870000], ['Pep Chavarría', 89800, 2032],
  // eng-coventry
  ['Bobby Thomas', 8100, 2027, 50000], ['Jack Rudoni', 18400, 2028, 290000], ['Haji Wright', 29900, 2027, 600000], ['Ellis Simms', 29900, 2027, 470000],
  ['Gustavo Hamer', 53900, 2029, 930000], ['Aurèle Amenda', 53900, 2031, 930000], ['Caleb Yirenkyi', 71800, 2031, 930000],
  ['Loum Tchaouna', 71800, 2031, 930000], ['Taiwo Awoniyi', 71800, 2028, 930000], ['Sidiki Cherif', 59900, 2031, 620000], ['Stephen Mfuni', 6000, 2027],
  // eng-crystalpalace
  ['Dean Henderson', 119800, 2028, 1870000], ['Chris Richards', 65900, 2027, 860000], ['Adam Wharton', 35900, 2029, 370000],
  ['Ismaïla Sarr', 89800, 2029, 930000], ['Jørgen Strand Larsen', 119800, 2030, 930000], ['Óscar Mingueza', 59900, 2030, 930000],
  ['Yeremy Pino', 107800, 2030, 1800000], ['Quinten Timber', 71800, 2031, 930000], ['Evann Guessand', 107800, 2030, 670000],
  ['Anan Khalaili', 71800, 2031, 930000], ['Zavier Gozo', 41900, 2031, 620000], ['Jaydee Canvot', 24000, 2030, 190000],
  // eng-derby
  ['Sammie Szmodics', 32300, 2028, 200000],
  // eng-everton
  ['Jordan Pickford', 179600, 2029, 1200000], ['James Tarkowski', 143700, 2028, 1560000], ['Jarrad Branthwaite', 143700, 2030, 2240000],
  ['Jake O\'Brien', 47900, 2028, 370000], ['Vitaliy Mykolenko', null, 2029], ['James Garner', 89800, 2030, 1560000],
  ['Kiernan Dewsbury-Hall', 95800, 2030, 1490000], ['Jack Grealish', 269400, 2027, 2800000], ['Thierno Barry', 59900, 2029, 930000],
  ['Brennan Johnson', 89800, 2030, 620000], ['Hayden Hackney', 71800, 2031, 930000], ['Ainsley Maitland-Niles', 71800, 2029, 930000],
  ['Christian Nørgaard', 95800, 2028, 620000], ['Merlin Röhl', 59900, 2030, 620000], ['Tyler Dibling', 59900, 2029, 470000],
  ['Tyrique George', 29900, 2030, 600000], ['Harrison Armstrong', 4300, 2028, 40000],
  // eng-forest
  ['Liam Delap', 119800, 2031, 1560000], ['Daniel Muñoz', 83800, 2029, 930000], ['Matz Sels', 59900, 2027, 470000], ['Murillo', 89800, 2029, 700000],
  ['Nikola Milenković', 125700, 2029, 930000], ['Ola Aina', 59900, 2028, 620000], ['Neco Williams', 95800, 2030, 1200000],
  ['Ibrahim Sangaré', 89800, 2028, 1170000], ['Morgan Gibbs-White', 119800, 2028, 1200000], ['Callum Hudson-Odoi', 107800, 2028, 1800000],
  ['Dan Ndoye', 101800, 2030, 930000], ['Chris Wood', 119800, 2027, 1560000], ['Xaver Schlager', 71800, 2028, 1200000],
  ['Arnaud Kalimuendo', 59900, 2030, 620000], ['Ousmane Diomande', 77800, 2030, 1560000], ['Igor Jesus', 47900, 2029, 750000],
  ['James McAtee', 47900, 2030, 620000], ['Nicolò Savona', 71800, 2030, 560000], ['Jair Cunha', 59900, 2030, 930000],
  // eng-fulham
  ['Bernd Leno', 143700, 2027, 620000], ['Joachim Andersen', 107800, 2029, 930000], ['Calvin Bassey', 53900, 2027, 600000],
  ['Antonee Robinson', 59900, 2028, 620000], ['Kenny Tete', 77800, 2028, 1010000], ['Sander Berge', 65900, 2029, 720000],
  ['Emile Smith Rowe', 71800, 2029, 930000], ['Alex Iwobi', 95800, 2028, 1200000], ['Rodrigo Muniz', 83800, 2030, 480000],
  ['Gonzalo García', 95800, 2031, 1200000], ['Hugo Larsson', 71800, null, 620000], ['Oscar Bobb', 83800, 2031, 520000],
  ['Shea Charles', 65900, 2031, 1200000], ['Josh King', 12000, 2029, 120000],
  // eng-hull
  ['Ilyas Ansah', 41900, 2031, 620000], ['Jack Butland', 35900, 2028, 420000], ['Brooke Norton-Cuffy', 53900, 2031, 930000],
  ['Konstantinos Tzolakis', 71800, 2031, 930000], ['Lucas Herrington', 18000, 2031, 300000],
  // eng-ipswich
  ['Saša Lukić', 71800, 2030, 930000], ['Leif Davis', 35900, 2029, 620000], ['Jack Clarke', 29900, 2029, 930000], ['Abdul Fatawu', 53900, 2031, 930000],
  ['Darnell Furlong', 24000, 2028, 150000], ['Exequiel Palacios', 119800, 2030, 1560000], ['Kjell Scherpen', 53900, 2030, 930000],
  ['Daizen Maeda', 59900, 2029, 930000], ['Kasey McAteer', 35900, 2029, 280000], ['Marcelino Núñez', 41900, 2029, 330000],
  ['Sindre Walle Egeli', 29900, 2030, 620000],
  // eng-leeds
  ['Joe Rodon', 59900, 2030, 620000], ['Jaka Bijol', 59900, 2030, 930000], ['Jayden Bogle', 59900, 2030, 1200000], ['Ethan Ampadu', 47900, 2027, 540000],
  ['Ao Tanaka', 29900, 2028, 140000], ['Anton Stach', 65900, 2030, 860000], ['Daniel James', 89800, 2029, 720000],
  ['Lukas Nmecha', 71800, 2027, 1120000], ['James Trafford', 155700, 2031], ['Tarik Muharemović', 119800, 2031], ['Nico Elvedi', 71800, 2029, 930000],
  ['Melvin Bard', 53900, null], ['Gabriel Gudmundsson', 71800, 2029, 1120000], ['James Justin', 47900, 2029, 300000],
  ['Noah Okafor', 83800, 2029, 1020000], ['Sean Longstaff', 95800, 2029, 620000], ['Jean-Mattéo Bahoya', 29900, 2027],
  // eng-leicester
  ['Jakub Stolarczyk', 15000, 2027, 90000], ['Jannik Vestergaard', 47900, 2027, 750000],
  // eng-liverpool
  ['Giorgi Mamardashvili', 77800, 2031, 930000], ['Virgil van Dijk', 419100, 2027, 6230000], ['Jeremie Frimpong', 119800, 2030, 2160000],
  ['Conor Bradley', 89800, 2029, 930000], ['Milos Kerkez', 89800, 2030, 1560000], ['Ryan Gravenberch', 335300, 2032, 3110000],
  ['Alexis Mac Allister', 179600, 2028, 3110000], ['Dominik Szoboszlai', 299400, 2031, 1560000], ['Wataru Endo', 59900, 2027, 930000],
  ['Florian Wirtz', 239500, 2031, 4670000], ['Cody Gakpo', 239500, 2030, 3110000], ['Hugo Ekitiké', 239500, 2031, 4670000],
  ['Federico Chiesa', 179600, 2028, 2160000], ['Alexander Isak', 299400, 2031, 6230000], ['Ronald Araújo', 245500, 2031],
  ['Bradley Barcola', 299400, 2031, 3110000], ['Jérémy Jacquet', 143700, 2031, 1560000], ['Giovanni Leoni', 59900, 2031, 370000],
  ['Kostas Tsimikas', null, 2027], ['Víctor Muñoz', 89800, 2032, 1200000],
  // eng-mancity
  ['Antoine Semenyo', 179600, 2031, 4670000], ['Enzo Fernández', 419100, 2031, 3110000], ['Marc Guéhi', 359200, 2031, 4670000],
  ['Iliman Ndiaye', 119800, 2031, 1560000], ['Rúben Dias', 299400, 2029, 4670000], ['Joško Gvardiol', 299400, 2031, 1560000],
  ['Abdukodir Khusanov', 89800, 2031, 1560000], ['Rayan Aït-Nouri', 95800, 2030, 1560000], ['Rico Lewis', 29900, 2028, 190000],
  ['Mateo Kovačić', 167600, 2027, 2160000], ['Phil Foden', 335300, 2030, 1560000], ['Rayan Cherki', 209600, 2030, 2160000],
  ['Jérémy Doku', 179600, 2031, 3110000], ['Erling Haaland', 628700, 2034, 15570000], ['Elliot Anderson', 299400, 2031, 3110000],
  ['Ayyoub Bouaddi', 41900, 2031, 1560000], ['Gerónimo Rulli', 47900, 2028, 930000], ['Gianluigi Donnarumma', 299400, 2030, 4670000],
  ['Nico O\'Reilly', 35900, 2030, 930000],
  // eng-manutd
  ['Youri Tielemans', 239500, 2031, 3110000], ['Carlos Baleba', 107800, 2031, 1560000], ['Matthijs de Ligt', 233500, 2029, 3110000],
  ['Lisandro Martínez', 143700, 2027, 3110000], ['Leny Yoro', 143700, 2029, 3110000], ['Harry Maguire', 179600, 2027, 3110000],
  ['Diogo Dalot', 101800, 2028, 1870000], ['Noussair Mazraoui', 161700, 2028, 3110000], ['Luke Shaw', 179600, 2027, 3110000],
  ['Patrick Dorgu', 47900, 2030, 1870000], ['Manuel Ugarte', 143700, 2029, 3110000], ['Kobbie Mainoo', 179600, 2031, 3110000],
  ['Bruno Fernandes', 359200, 2027, 4670000], ['Matheus Cunha', 179600, 2030, 3590000], ['Mason Mount', 239500, 2028, 3110000],
  ['Bryan Mbeumo', 179600, 2030, 3590000], ['Amad Diallo', 143700, 2030, 3110000], ['Benjamin Šeško', 191600, 2030, 3590000],
  ['Joshua Zirkzee', 125700, 2029, 1870000], ['Marcus Rashford', 389200, 2028, 3110000], ['Andrey Santos', 89800, 2031, 3110000],
  ['Senne Lammens', 71800, 2030, 1870000],
  // eng-middlesbrough
  ['Riley McGree', 18000, 2028, 230000], ['Tommy Conway', 12000, 2028, 160000], ['Connor Barron', 6000, 2028, 60000],
  ['Will Lankshear', 29900, 2031, 390000],
  // eng-newcastle
  ['Tino Livramento', 59900, 2028, 620000], ['Sven Botman', 167600, 2030, 1560000], ['Fabian Schär', null, 2027], ['Dan Burn', 89800, 2027, 1170000],
  ['Joelinton', 179600, 2028, 1200000], ['Harvey Barnes', 95800, 2028, 1260000], ['Jacob Murphy', 41900, 2027, 440000],
  ['Anthony Elanga', 95800, 2030, 750000], ['Bazoumana Touré', 53900, 2031, 1200000], ['Amar Dedić', 107800, 2031, 1200000],
  ['Lukáš Horníček', 107800, 2031], ['Aladji Bamba', 71800, 2031, 1560000], ['Ewen Jaouen', 35900, 2030, 620000], ['Jacob Ramsey', 143700, 2030, 620000],
  ['Malick Thiaw', 79600, 2029, 620000], ['Matias Fernandez-Pardo', 89800, 2031, 1560000], ['Sean Steur', 53900, 2031, 930000],
  ['Yoane Wissa', 167600, 2029, 1200000],
  // eng-portsmouth
  ['Colby Bishop', 11500, 2028, 150000],
  // eng-southampton
  ['James Ward-Prowse', 119800, 2028, 1560000], ['Flynn Downes', 35900, 2028, 470000], ['Caspar Jander', 24000, 2028, 310000],
  ['Finn Azaz', 59900, 2029, 780000], ['Lewis Dobbin', 47900, 2030, 620000],
  // eng-stoke
  ['Ethan Galbraith', 24000, 2030, 310000],
  // eng-sunderland
  ['Robin Roefs', 47900, 2031, 620000], ['Reinildo Mandava', 41900, 2027, 650000], ['Dan Ballard', 53900, 2029, 930000],
  ['Granit Xhaka', 131700, 2027, 1800000], ['Noah Sadiki', 53900, 2030, 700000], ['Enzo Le Fée', 89800, 2029, 930000],
  ['Chris Rigg', 35900, 2030, 620000], ['Chemsdine Talbi', 59900, 2030, 930000], ['Wilson Isidor', 47900, 2030, 620000], ['Kevin Danso', 71800, null],
  ['Thomas Meunier', 77800, 2028, 1560000], ['Malick Fofana', 59900, 2031, 930000], ['Brian Brobbey', 89800, 2029, 930000],
  ['Habib Diarra', 84400, 2030, 1310000], ['Jules Ahoka', 47900, 2031, 620000], ['Nilson Angulo', 59900, 2030, 310000],
  ['Nordi Mukiele', 107800, 2029, 1200000],
  // eng-swansea
  ['Ross Stewart', 24000, 2029, 310000],
  // eng-tottenham
  ['Marcos Senesi', 179600, 2030, 3110000], ['Jan Paul van Hecke', 119800, 2031, 1560000], ['Martin Dúbravka', 35900, 2027],
  ['Omar Marmoush', 329300, null], ['Sandro Tonali', 329300, 2032, 1560000], ['Micky van de Ven', 287400, 2031, 1560000],
  ['Pedro Porro', 101800, 2028, 1870000], ['Destiny Udogie', 89800, 2030, 1870000], ['Lucas Bergvall', 107800, 2031, 1560000],
  ['Archie Gray', 59900, 2030, 1560000], ['James Maddison', 203600, 2028, 3110000], ['Dejan Kulusevski', 131700, 2028, 1870000],
  ['Mohammed Kudus', 179600, 2031, 3110000], ['Dominic Solanke', 119800, 2030, 2400000], ['Richarlison', 107800, 2027, 2400000],
  ['Conor Gallagher', 179600, 2031, 3110000], ['Mykhailo Mudryk', 116200, null], ['Alfie Dorrington', null, 2029],
  ['Andy Robertson', 191600, 2030, 1560000], ['Mateus Fernandes', 239500, 2031, 3110000], ['Mathys Tel', 59900, 2031, 1560000],
  ['Tosin Adarabioyo', 143700, 2030, 930000], ['Xavi Simons', 239500, 2030, 3110000],
  // eng-watford
  ['Stephy Mavididi', 11500, 2028, 70000], ['Jordan Zemura', 9800, 2027, 130000],
  // eng-westham
  ['Joël Piroe', 47900, 2027, 300000], ['Alphonse Areola', 143700, 2027, 930000], ['Mads Hermansen', 53900, 2030, 310000],
  ['Max Kilman', 119800, 2031, 1870000], ['Konstantinos Mavropanos', 59900, 2028, 620000], ['Tomáš Souček', 107800, 2027, 1400000],
  ['Jarrod Bowen', 179600, 2030, 2800000], ['Taty Castellanos', 92200, 2030, 570000], ['Soungoutou Magassa', 41900, 2031, 440000],
  // eng-wolves
  ['Raúl Jiménez', 119800, 2028, 1560000], ['Kieran Trippier', 119800, 2028, 1560000], ['José Sá', 89800, 2028, 1170000],
  ['Toti Gomes', 95800, 2029, 1250000], ['Jean-Ricner Bellegarde', 89800, 2028, 1170000], ['Marshall Munetsi', 83800, 2028, 1090000],
  ['Adam Armstrong', 77800, 2029, 1010000],
  // eng-wrexham
  ['Ollie Rathbone', 18000, 2028, 230000], ['Josh Windass', 18000, 2028, 230000], ['Kieffer Moore', 35900, 2028, 470000],
  ['Nathan Broadhead', 15000, 2029, 190000],
  // esp-alaves
  ['Antonio Sivera', 35000, 2030, 260000], ['Jonny Otto', 12500, 2027, 100000], ['Antonio Blanco', 20000, 2027, 160000],
  ['Toni Martínez', 34300, 2028, 530000], ['Grégoire Swiderski', null, 2027],
  // esp-athletic
  ['Unai Simón', 96200, 2029, 500000], ['Dani Vivian', 70000, 2032, 500000], ['Aitor Paredes', 40000, 2029, 500000],
  ['Yuri Berchiche', 60000, 2027, 780000], ['Mikel Jauregizar', 40000, 2031, 500000], ['Oihan Sancet', 80000, 2032, 500000],
  ['Nico Williams', 253000, 2035, 2500000, 90000000], ['Iñaki Williams', 219300, 2028, 3000000], ['Gorka Guruzeta', 46200, 2028, 250000],
  ['Álex Berenguer', 57700, 2027, 250000], ['Jesús Areso', 86500, 2031, 1350000], ['Alex Padilla', 14400, 2029, 90000],
  ['Beñat Gerenabarrena', null, 2027], ['Robert Navarro', 23000, 2030, 150000], ['Christian Imga', null, 2031],
  // esp-atletico
  ['Cristian Romero', 185000, 2031, 1900000], ['Jan Oblak', 375000, 2028, 3500000], ['Robin Le Normand', 120000, 2029, 1500000],
  ['David Hancko', 123000, 2030, 950000], ['Marcos Llorente', 160000, 2027, 2300000], ['Koke', 115000, 2027, 1300000],
  ['Pablo Barrios', 107500, 2030, 950000], ['Johnny Cardoso', 80200, 2030, 630000], ['Álex Baena', 160000, 2030, 2300000],
  ['Giuliano Simeone', 15000, 2028, 160000], ['Julián Álvarez', 240000, 2030, 4500000], ['Alexander Sørloth', 138500, 2028, 1100000],
  ['Ademola Lookman', 240000, 2030, 2000000], ['Jonathan David', 215000, null], ['Alejandro Grimaldo', 160000, 2030, 2300000],
  ['Lee Kang-in', 115000, 2031, 1300000], ['Morten Hjulmand', 115000, 2031, 1200000], ['Rodrigo Mendoza', 53800, 2031, 340000],
  ['Jorge Domínguez', 800, 2028, 130000], ['Salvi Esquivel', null, 2027],
  // esp-barcelona
  ['Rodri', 385000, 2030, 8700000], ['Anthony Gordon', 211500, 2031, 2500000], ['Joan García', 115400, 2031, 900000],
  ['Wojciech Szczęsny', 57700, 2027, 1300000], ['Pau Cubarsí', 77000, 2029, 1500000, 500000000], ['Eric García', null, 2031],
  ['Andreas Christensen', 173000, 2028, 3700000], ['Jules Koundé', 300000, 2030, 5000000], ['Alejandro Balde', 35000, 2028, 1300000, 1000000000],
  ['Frenkie de Jong', 365000, 2029, 6500000], ['Pedri', 240000, 2030, 5000000], ['Gavi', 175000, 2030, 3700000], ['Dani Olmo', 240000, 2031, 8000000],
  ['Fermín López', 175000, 2031, 3700000], ['Lamine Yamal', 320000, 2031, 10000000], ['Raphinha', 320000, 2028, 5000000],
  ['Karim Adeyemi', 225000, 2031, 1300000], ['Dominik Livaković', 77000, 2030, 500000], ['João Cancelo', 220000, 2028, 2000000],
  ['Gabriel Jesus', 250000, 2028], ['Marc Bernal', 10000, 2027, 380000],
  // esp-betis
  ['Diego Llorente', 57700, 2028, 600000], ['Marc Bartra', 50000, 2027, 390000], ['Natan', 57700, 2030, 900000], ['Pablo Fornals', 57700, 2029, 600000],
  ['Isco', 115400, 2027, 1800000], ['Giovani Lo Celso', 77000, 2028, 1000000], ['Abde Ezzalzouli', 38500, 2029, 240000],
  ['Antony', 86500, 2029, 1120000], ['Cucho Hernández', 77000, 2030, 1000000], ['Dani Ceballos', null, 2029], ['Troy Parrott', 61500, 2031, 1000000],
  ['Álvaro Fidalgo', 38500, 2030, 240000],
  // esp-celta
  ['Iván Villar', 20000, 2027, 210000], ['Carl Starfelt', 30500, 2027, 320000], ['Ilaix Moriba', 27000, 2029, 420000],
  ['Borja Iglesias', 46000, 2027, 600000], ['Williot Swedberg', 25000, 2029, 200000], ['Jones El-Abdellaoui', 9600, 2029, 60000],
  // esp-deportivo
  ['José María Giménez', 120000, 2028, 1500000], ['Marc Casadó', 10000, 2028, 380000], ['Yeremay Hernández', 12100, 2030, 170000],
  ['Angeliño', 54000, null], ['Pierre-Emerick Aubameyang', 57700, 2028, 120000], ['Jonathan Asp Jensen', 3500, 2031, 120000],
  ['David Mella', 1500, 2029, 20000], ['Lucas Noubi', 6000, 2029, 80000],
  // esp-elche
  ['Matías Dituro', 12500, 2027, 130000], ['Pedro Bigas', 20000, 2027, 160000], ['Marc Aguado', 9600, 2027, 120000],
  ['Javier Morcillo', 7500, 2030, 150000], ['Buba Sangaré', 12500, 2031, 250000], ['Facundo Buonanotte', 28800, 2027], ['Ali Houary', null, 2028],
  // esp-espanyol
  ['Marko Dmitrović', 23000, 2028, 240000], ['Pol Lozano', 20000, 2027, 160000], ['Javi Puado', 38500, 2030, 600000],
  ['Roberto Fernández', 38500, 2031, 600000],
  // esp-getafe
  ['David Soria', null, 2030], ['Djené', 35000, 2027, 780000], ['Borja Mayoral', 77000, 2027, 1200000], ['Dani Carvajal', null, 2027],
  ['Mario Martín', 28000, 2030, 220000], ['Davinchi', 2900, 2028, 40000], ['Jean Ives Valou', null, 2027],
  // esp-girona
  ['Fran Beltrán', 25000, 2030, 100000], ['Paulo Gazzaniga', 27000, 2027, 210000], ['Bryan Gil', 57700, 2030, 750000],
  // esp-levante
  ['Mathew Ryan', 23000, 2027, 260000], ['Iván Romero', 22000, 2028, 290000], ['Aïssa Mandi', 17300, 2028, 250000], ['Dani Requena', null, 2027],
  ['Nacho Pérez', null, 2028], ['Ifeanyi Ndukwe', 5800, 2027], ['Paco Cortés', 3800, 2028, 20000],
  // esp-mallorca
  ['Martin Valjent', 57500, 2029, 900000], ['Sergi Darder', 126000, 2028, 1970000],
  // esp-osasuna
  ['Sergio Herrera', 38500, 2028, 600000], ['Alejandro Catena', 28800, 2028, 370000], ['Lucas Torró', 38500, 2027, 600000],
  ['Aimar Oroz', 28800, 2029, 370000, 30000000], ['Rubén García', 27000, 2028, 350000], ['Ante Budimir', 48000, 2027, 500000],
  ['Romain Del Castillo', 30000, 2028, 350000], ['Iñigo Arguibide', 5000, 2027, 30000],
  // esp-oviedo
  ['Aarón Escandell', 16400, 2027, 170000],
  // esp-racing
  ['Iván Martín', 50000, 2030, 350000], ['Sergio Canales', 24000, 2028, 350000], ['Julen Agirrezabala', 30000, 2031, 350000],
  ['Yassir Zabiri', 15700, 2027], ['Jorge Salinas', 4000, 2029, 60000], ['Iker Luque', 15000, 2028, 350000],
  // esp-rayo
  ['Augusto Batalla', 30000, 2030, 470000], ['Florian Lejeune', 34600, 2027, 540000], ['Andrei Rațiu', 20000, 2028, 160000],
  ['Pathé Ciss', 20000, 2027, 120000], ['Unai López', 25000, 2029, 390000], ['Isi Palazón', 30000, 2028, 470000],
  ['Jorge de Frutos', 27000, 2028, 350000], ['Álvaro García', 40000, 2028, 620000], ['Rayane Belaid', null, 2031], ['Marco de las Sias', null, 2027],
  // esp-realmadrid
  ['Marc Cucurella', 240000, 2032, 2500000], ['Ibrahima Konaté', 384000, 2030, 4000000], ['Bernardo Silva', 400000, 2028, 10000000],
  ['Thibaut Courtois', 290000, 2027, 3000000], ['Andriy Lunin', 67000, 2030, 520000], ['Antonio Rüdiger', 280000, 2027, 4200000],
  ['Éder Militão', 280000, 2028, 2000000], ['Dean Huijsen', 173000, 2030, 1080000], ['Raúl Asencio', 120000, 2031, 940000],
  ['Trent Alexander-Arnold', 320000, 2031, 5000000], ['Álvaro Carreras', 145000, 2030, 900000], ['Ferland Mendy', 200000, 2028, 2300000],
  ['Aurélien Tchouaméni', 200000, 2028, 2100000], ['Federico Valverde', 320000, 2029, 5000000], ['Eduardo Camavinga', 240000, 2029, 2500000],
  ['Jude Bellingham', 400000, 2029, 6240000], ['Arda Güler', 173000, 2032, 1300000], ['Rodrygo', null, 2028], ['Brahim Díaz', 140000, 2027, 1080000],
  ['Vinícius Júnior', 600000, 2032, 12300000], ['Kylian Mbappé', 600000, 2029, 30000000], ['Endrick', 80000, 2030, 1500000],
  ['Denzel Dumfries', 200000, 2030, 2500000], ['Yan Diomande', 173000, 2033, 1100000], ['Carlos Espí', 61500, 2031, 500000],
  // esp-realsociedad
  ['Yangel Herrera', 77000, 2030, 800000], ['Álex Remiro', 77000, 2027, 1000000], ['Igor Zubeldia', 58000, 2029, 750000],
  ['Jon Aramburu', 38500, 2030, 400000], ['Sergio Gómez', 48000, 2030, 620000], ['Takefusa Kubo', 77000, 2029, 1200000],
  ['Ander Barrenetxea', 65000, 2030, 680000], ['Mikel Oyarzabal', 115400, 2028, 1800000], ['Orri Óskarsson', 23000, 2030, 180000],
  ['Mamadou Sarr', 41900, 2033], ['Jon Martín', 23000, 2032, 260000], ['Héctor Fort', 25000, 2031, 550000],
  // esp-sevilla
  ['José Ángel Carmona', 44000, 2028, 340000], ['Lucien Agoumé', 50000, 2028, 390000], ['Rubén Vargas', 57500, 2029, 600000],
  ['Isaac Romero', 63500, 2028, 660000], ['Youssouf Fofana', null, 2028], ['Lucas Stassin', 45000, 2029, 350000], ['Julio Díaz', 15000, 2031, 350000],
  ['Fran González', 23000, 2031],
  // esp-valencia
  ['Arnau Martínez', 48500, 2031, 350000], ['Stole Dimitrievski', null, 2028], ['César Tárrega', 48000, 2030, 370000],
  ['Mouctar Diakhaby', 67300, 2027, 1050000], ['José Gayà', 96200, 2027, 1500000], ['Javi Guerra', 48000, 2029, 620000], ['Pepelu', 28800, 2028, 300000],
  ['Diego López', 28800, 2029, 300000], ['Hugo Duro', 77000, 2028, 1200000], ['Ryunosuke Sato', 23000, 2031, 550000],
  // esp-villarreal
  ['Carlos Romero', null, 2027], ['Luiz Júnior', 38500, 2030, 250000], ['Juan Foyth', 77000, 2029, 800000], ['Logan Costa', 48000, 2031, 620000],
  ['Renato Veiga', 57700, 2031, 750000], ['Sergi Cardona', 28800, 2027, 250000], ['Santi Comesaña', 48000, 2028, 300000],
  ['Pape Gueye', 67700, 2028, 700000], ['Nicolas Pépé', 67300, 2028, 880000], ['Ayoze Pérez', 77000, 2028, 600000],
  ['Gerard Moreno', 67300, 2027, 1050000], ['Georges Mikautadze', 86500, 2030, 1120000], ['Péter Gulácsi', 67300, 2028, 500000],
  ['Nathan Saliba', 35000, 2031, 970000], ['Santiago Mouriño', 28800, 2030, 150000], ['Tani Oluwaseyi', 48000, 2030, 200000],
  ['Thiago Fernández', null, 2031], ['Alex Freeman', null, 2032], ['Carlos Macià', null, 2031], ['Pau Navarro', 30000, 2031, 550000],
  ['Alassane Diatta', null, 2030],
  // eur-paok
  ['Kristijan Jakić', 44000, 2028, 570000],
  // eur-slavia
  ['David Jurásek', null, 2029],
  // fra-angers
  ['Jordan Lefort', 41900, 2029, 550000], ['Anthony Lopes', 34600, 2028, 250000], ['Amine El Ouazzani', 12500, null],
  ['Prosper Peter', 4200, 2028, 60000], ['Harouna Djibirin', 5200, 2028, 70000], ['Anthony Bermont', 9200, 2027], ['Bané Diatta', null, 2030],
  ['Emmanuel Biumla', 15800, 2028, 200000],
  // fra-auxerre
  ['Arthur Piedfort', null, 2030], ['Rayan Mandengue', null, 2028], ['Lamfia Dioubaté', null, 2029], ['Elikya Legros', 6900, 2030, 180000],
  ['Telli Siwe', 4200, 2029, 60000],
  // fra-brest
  ['Brendan Chardonnet', 25000, 2027, 380000], ['Kenny Lala', 27000, 2027, 420000], ['Hugo Magnetti', 21000, 2027, 330000],
  ['Ludovic Ajorque', 49000, 2027, 640000], ['Gautier Lloris', 34600, 2028, 550000], ['Joseph Nonge', null, 2029], ['Noah Edjouma', null, 2027],
  ['Raphaël Le Guen', 3100, 2029, 40000],
  // fra-lemans
  ['Habib Diallo', 46000, 2029, 250000], ['Noa Boissé', 1100, 2029, 10000], ['Daouda Traoré', null, 2027],
  // fra-lens
  ['Jean-Clair Todibo', 67300, null, 550000], ['Robin Risser', 23000, 2030, 180000], ['Jonathan Gradit', 48000, 2028, 300000],
  ['Ruben Aguilar', 32000, 2028, 490000], ['Florian Thauvin', 46200, 2028, 720000], ['Odsonne Édouard', 77000, 2028, 1200000],
  ['Franjo Ivanović', 23000, null], ['Andrija Bulatovic', 6900, 2030, 90000],
  // fra-lille
  ['Berke Özer', 34600, 2029, 220000], ['Nathan Ngoy', 22500, 2029, 140000], ['Romain Perraud', 38700, 2028, 500000],
  ['Benjamin André', 55000, 2028, 710000], ['Hákon Arnar Haraldsson', 21000, 2028, 220000], ['Osame Sahraoui', 23000, 2029, 180000],
  ['Hamza Igamane', 31000, 2030, 400000], ['Ethan Mbappé', 14500, 2027, 90000], ['Maxima Goffi', null, 2028], ['Isaac Cossier', null, 2030],
  // fra-lorient
  ['Yvon Mvogo', 27000, 2027, 170000], ['Tosin Aiyegun', 23000, 2027, 140000], ['Arthur Avom', null, 2027], ['Gabin Bernardeau', 12700, 2030, 240000],
  ['Noah Mbamba', 7200, 2027],
  // fra-lyon
  ['Dominik Greif', 23000, 2029, 150000], ['Moussa Niakhaté', 69200, 2028, 1080000], ['Clinton Mata', 34600, 2028, 360000],
  ['Nicolás Tagliafico', null, 2027], ['Corentin Tolisso', 105000, 2027, 500000], ['Tanner Tessmann', 41500, 2029, 540000],
  ['Pavel Šulc', 28800, 2030, 250000], ['Ernest Nuamah', 53000, 2028, 830000], ['Tyler Morton', 28800, 2030, 250000], ['Zachary Athekame', 21200, 2027],
  ['Kail Boudache', null, 2031], ['Noah Nartey', null, 2030], ['Khalis Merah', 16400, 2029, 100000], ['Julien Duranville', 34600, 2031, 350000],
  // fra-marseille
  ['Nayef Aguerd', 92000, 2030, 540000], ['CJ Egan-Riley', 44200, 2028, 460000], ['Pierre-Emile Højbjerg', 115000, 2028, 1200000],
  ['Geoffrey Kondogbia', 105000, 2027, 1000000], ['Amine Gouiri', 86500, 2029, 1120000], ['Igor Paixão', 81000, 2030, 900000],
  ['Emerson Palmieri', 57700, 2027, 750000], ['Keyliane Abdallah', null, 2028], ['Timothy Weah', 85500, 2030, 1110000],
  ['Ulisses Garcia', 27000, 2028, 170000], ['Nouhoum Kamissoko', null, 2027],
  // fra-metz
  ['Jonathan Fischer', 15800, 2029, 200000],
  // fra-monaco
  ['Philipp Köhn', 23000, 2028, 300000], ['Mohammed Salisu', 57700, 2028, 600000], ['Eric Dier', 77000, 2028, 1300000],
  ['Vanderson', 57700, 2028, 1000000], ['Denis Zakaria', 77000, 2028, 1170000], ['Lamine Camara', 18500, 2030, 240000],
  ['Aleksandr Golovin', 75000, 2029, 1170000], ['Takumi Minamino', 86500, 2027, 900000], ['Ansu Fati', 71200, 2030, 1300000],
  ['Folarin Balogun', 55200, 2028, 430000], ['Matthis Abline', 69200, 2031, 650000], ['Lucas Michal', 7700, 2029, 50000],
  ['Lukas Hradecky', 50000, 2027, 780000], ['Paris Brunner', 9600, 2028, 60000], ['Sadibou Sané', 34500, 2031, 450000],
  // fra-nice
  ['Mohamed Amoura', 72000, null], ['Laurent Abergel', 38800, 2029, 750000], ['Gauthier Hein', 34600, 2029, 280000],
  ['Yehvann Diouf', 21000, 2030, 320000], ['Hicham Boudaoui', 38500, 2027, 240000], ['Morgan Sanson', 50000, 2027, 520000],
  ['Sofiane Diop', 81000, 2027, 380000], ['Djibril Coulibaly', 2900, 2028, 30000],
  // fra-parisfc
  ['Diego Coppola', 55000, 2031, 480000], ['Kevin Trapp', 48500, 2028, 620000], ['Lassine Sinayoko', 34600, 2029, 350000],
  ['Pablo Pagis', 28800, 2031, 350000], ['Obed Nkambadio', 9600, 2027, 80000], ['Ilan Kebbal', 12500, 2028, 200000], ['Emmanuel Mbemba', null, 2030],
  // fra-psg
  ['Lucas Digne', 127000, 2029, 2400000], ['Ferran Torres', 254000, 2031, 3600000], ['Maghnes Akliouche', 127000, 2031, 3000000],
  ['Lucas Chevalier', 115000, 2030, 2400000], ['Marquinhos', 258000, 2028, 7000000], ['Willian Pacho', 254000, 2031, 3600000],
  ['Lucas Beraldo', 127000, 2031, 3600000], ['Illia Zabarnyi', 105000, 2030, 3600000], ['Achraf Hakimi', 258000, 2030, 7000000],
  ['Nuno Mendes', 185000, 2029, 4800000], ['Lucas Hernández', 254000, 2028, 4800000], ['João Neves', 254000, 2031, 3600000],
  ['Fabián Ruiz', 254000, 2028, 3600000], ['Warren Zaïre-Emery', 220000, 2029, 4800000], ['Senny Mayulu', 69200, 2031, 2400000],
  ['Désiré Doué', 115000, 2029, 4800000], ['Khvicha Kvaratskhelia', 208000, 2029, 4800000], ['Ousmane Dembélé', 346000, 2028, 7000000],
  ['Mika Godts', 127000, 2031, 3000000], ['Naoufel El Hannach', null, 2027],
  // fra-rennes
  ['Arnaud Nordin', 34500, 2029, 350000], ['Esteban Lepaul', 42000, 2029, 550000], ['Issa Soumaré', 23000, 2030, 350000],
  ['Adrien Thomasson', 17300, 2029, 350000], ['Brice Samba', 92000, 2029, 1800000], ['Valentin Rongier', 92000, 2028, 1440000],
  ['Ludovic Blas', 53000, 2027, 820000], ['Charlie Cresswell', 20000, null], ['Eliezer Mayenda', 38500, 2031, 350000],
  ['Mahamadou Nagida', 7700, 2029, 60000], ['Abdelhamid Aït Boudlal', 2900, 2028, 20000],
  // fra-strasbourg
  ['Filip Jørgensen', 57700, null], ['Conrad Harder', 72000, null], ['Sebastian Nanasi', 21000, 2029, 330000], ['Dário Essugo', 36400, null],
  ['Diogo Sousa', 23100, 2031, 350000], ['Samir El Mourabet', 9600, 2027, 100000], ['Samuel Amo-Ameyaw', 9600, 2029, 120000],
  ['Karim Coulibaly', 12600, 2031, 340000], ['Genesis Antwi', null, 2027],
  // fra-toulouse
  ['Guillaume Restes', 19200, 2028, 250000], ['Rasmus Nicolaisen', 41900, 2027, 550000], ['Cristian Cásseres', 23000, 2028, 280000],
  ['Aron Dønnum', 31500, 2027, 410000], ['Mathis Amougou', 21000, null], ['Thomas Jørgensen', null, 2030], ['Santiago Hidalgo', 12300, 2029, 160000],
  ['Alexis Vossah', 12700, 2030, 180000], ['Sion Oppong', null, 2030], ['Seny Koumbassa', 6900, 2030, 90000],
  // ger-augsburg
  ['Finn Dahmen', 38500, 2027, 600000], ['Jeffrey Gouweleeuw', 43500, 2027, 570000], ['Alexis Claude-Maurice', 34600, 2027, 540000],
  ['Yannik Keitel', 19200, 2028, 250000], ['Hennes Behrens', 36000, 2031, 350000], ['Mert Kömür', 19200, 2029, 300000],
  ['Rodrigo Ribeiro', 23000, 2031, 150000], ['Arijon Ibrahimovic', 30700, 2027], ['Uchenna Ogundu', 9000, 2031, 120000],
  ['Noahkai Banks', 12500, 2029, 130000],
  // ger-bayern
  ['Manuel Neuer', 288000, 2027], ['Jonas Urbig', 34500, 2029, 220000], ['Dayot Upamecano', 307700, 2030, 4000000],
  ['Jonathan Tah', 230800, 2029, 3600000], ['Kim Min-jae', 230000, 2028, 3000000], ['Hiroki Ito', 72700, 2028, 570000],
  ['Alphonso Davies', 288000, 2030, 5000000], ['Josip Stanišić', 127000, 2029, 990000], ['Konrad Laimer', 173100, 2027, 1800000],
  ['Joshua Kimmich', 385000, 2029, 3000000], ['Aleksandar Pavlović', 34600, 2029, 220000], ['Jamal Musiala', 480000, 2030, 6000000],
  ['Michael Olise', 259000, 2029, 2000000], ['Luis Díaz', 270000, 2029, 1500000], ['Lennart Karl', 10500, 2028, 100000],
  ['Harry Kane', 480000, 2027, 7500000], ['Nathaniel Brown', 100000, 2031, 1000000], ['Tom Bischof', 29000, 2029, 220000],
  ['Bara Sapoko Ndiaye', 5000, 2031],
  // ger-dortmund
  ['Ethan Nwaneri', 46500, null], ['Gregor Kobel', 192300, 2028, 1500000], ['Nico Schlotterbeck', 192300, 2031, 3700000],
  ['Waldemar Anton', 115300, 2028, 1500000], ['Ramy Bensebaini', 86500, 2027, 680000], ['Julian Ryerson', 96200, 2028, 600000],
  ['Emre Can', 100000, 2027, 4000000], ['Felix Nmecha', 115300, 2028, 1500000], ['Jobe Bellingham', 49500, 2030, 510000],
  ['Marcel Sabitzer', 144200, 2027, 500000], ['Maximilian Beier', 96200, 2029, 750000], ['Serhou Guirassy', 173000, 2028, 2000000],
  ['Joey Veerman', 67300, 2031, 500000], ['Konstantinos Karetsas', 67300, 2031],
  // ger-frankfurt
  ['Kauã Santos', 23000, 2030, 200000], ['Robin Koch', 96200, 2030, 1250000], ['Mario Götze', 71200, 2027, 1500000], ['Can Uzun', 25000, 2029, 260000],
  ['Ansgar Knauff', 28800, 2028, 150000], ['Jonathan Burkardt', 96200, 2030, 1600000], ['Noah Atubolu', 57700, null, 350000],
  ['Ritsu Dōan', 77000, 2030, 500000], ['Raphael Onyedika', 35700, 2031, 2500000], ['Elias Baum', 11500, 2028, 250000],
  ['Noël Aséko', 24000, 2031, 350000], ['Oscar Højlund', 9200, 2029, 120000],
  // ger-freiburg
  ['Matthias Ginter', 119200, 2027, 1300000], ['Patrick Osterhage', 28800, 2028, 250000], ['Mio Backhaus', 15000, 2030, 250000],
  // ger-gladbach
  ['Moritz Nicolas', 34600, 2029, 360000], ['Ko Itakura', 77000, 2030, 1200000], ['Joe Scally', 28800, 2027, 350000],
  ['Franck Honorat', 89400, 2029, 1400000], ['Kevin Stöger', 48000, 2027, 250000], ['Tim Kleindienst', null, 2028],
  ['Fabio Chiarodia', 12700, 2027, 170000], ['Jan Leszczynski', null, 2030],
  // ger-hamburg
  ['Miro Muheim', 36300, 2027, 470000], ['Fábio Vieira', null, 2030, 50000], ['Terem Moffi', 53800, 2029, 450000], ['David Møller Wolfe', 35000, 2027],
  ['Alexander Røssing-Lelesiit', 9000, 2030, 120000], ['Kofi Amoako', null, 2030], ['Shafiq Nandja', null, 2030],
  // ger-heidenheim
  ['Patrick Mainka', 38500, 2029, 600000], ['Jan Schöppner', 29000, 2028, 380000],
  // ger-hoffenheim
  ['Oliver Baumann', 68800, 2028, 900000], ['Ozan Kabak', 54400, 2030, 710000], ['Vladimír Coufal', 72500, 2028, 940000],
  ['Andrej Kramarić', 77000, 2028, 1000000], ['Patrick Wimmer', 77000, 2031, 500000], ['Adam Daghim', 55700, 2031, 350000],
  ['Mats Rots', 23000, 2031, 350000], ['Max Moerstedt', 9000, 2030, 120000],
  // ger-koln
  ['Thijs Dallinga', 57700, null], ['Ellyes Skhiri', 53800, 2028, 350000], ['Marvin Schwäbe', 43500, 2027, 570000],
  ['Said El Mala', 53800, 2031, 960000], ['Ragnar Ache', 55000, 2029, 860000], ['Rav van den Berg', 21700, 2030, 280000],
  ['Jahmai Simpson-Pusey', null, 2030], ['Mikey Moore', 5800, 2027], ['Paul Okon-Engstler', null, 2030],
  // ger-leipzig
  ['Maxime Estève', 60000, 2031, 780000], ['Ørjan Nyland', 25000, 2028, 250000], ['Christopher Nkunku', 177000, null],
  ['Rocco Reitz', 70000, 2031, 1000000], ['Maarten Vandevoordt', 28800, 2029, 350000], ['Willi Orbán', 107600, 2027, 1000000],
  ['Castello Lukeba', 90300, 2029, 950000], ['David Raum', 142700, 2027, 2600000], ['Ridle Baku', 67300, 2027, 500000],
  ['Christoph Baumgartner', 77000, 2028, 650000], ['Assan Ouédraogo', 24000, 2029, 250000], ['Antonio Nusa', 43200, 2029, 450000],
  ['Ezechiel Banzuzi', 28800, 2030, 250000],
  // ger-leverkusen
  ['Loïc Badé', 90300, 2030, 950000], ['Mark Flekken', 90400, 2028, 700000], ['Edmond Tapsoba', 96200, 2028, 650000],
  ['Jarell Quansah', 67300, 2030, 700000], ['Robert Andrich', 77000, 2028, 1000000], ['Malik Tillman', 72500, 2030, 750000],
  ['Ibrahim Maza', 48000, 2030, 380000], ['Nathan Tella', 34600, 2028, 450000], ['Christian Kofane', 6700, 2029, 50000],
  ['Patrik Schick', 192300, 2030, 3000000], ['Afonso Moreira', 67300, 2031], ['Guéla Doué', 72000, 2031, 1000000],
  ['Moussa Diaby', 115000, 2031, 1200000], ['Miguel Gutiérrez', 96200, 2031, 650000], ['Tim Oermann', null, 2029], ['Victor Boniface', 107700, 2028],
  // ger-mainz
  ['Phillip Tietz', 25400, 2028, 330000], ['Ransford Königsdörffer', 28800, 2029, 350000], ['Eric Martel', 12500, 2029, 250000],
  ['Robin Zentner', 48500, 2028, 750000], ['Nadiem Amiri', 55000, 2028, 860000], ['Kaishu Sano', 16300, 2028, 210000],
  ['Paul Nebel', 27300, 2027, 350000], ['Kacper Potulski', 5400, 2028, 70000],
  // ger-paderborn
  ['Marvin Pieringer', 28800, 2030, 350000], ['Ruben Müller', 4800, 2027, 60000], ['Deniz Zeitler', 5800, 2027], ['Florian Pruhs', 1500, 2027, 20000],
  // ger-schalke
  ['Hwang Hee-chan', 80000, null], ['Robin Gosens', 72000, null], ['Kenan Karaman', 21700, 2028, 280000], ['Vitalie Becker', 2100, 2027, 30000],
  ['Mert Can Ayhan', 3700, 2028, 50000], ['Luca Vozar', null, 2028],
  // ger-stuttgart
  ['Grischa Prömel', 28800, 2029, 350000], ['Jeff Chabot', 42300, 2028, 200000], ['Ameen Al-Dakhil', 28800, 2028, 100000],
  ['Maximilian Mittelstädt', 71200, 2028, 500000], ['Josha Vagnoman', 42300, 2028, 500000], ['Angelo Stiller', 86500, 2028, 1350000],
  ['Atakan Karazor', 36500, 2028, 150000], ['Chris Führich', 48000, 2028, 750000], ['Jamie Leweling', 53800, 2029, 400000],
  ['Bilal El Khannouss', 54400, 2030, 710000], ['Ermedin Demirović', 71200, 2028, 500000], ['Deniz Undav', 86500, 2027, 1350000],
  ['Leo Sauer', 38500, 2031, 800000], ['Dennis Seimen', null, 2029], ['Dženan Pejčinović', 48000, 2031], ['Laurin Ulrich', null, 2028],
  ['Leonidas Stergiou', null, 2028], ['Lorenz Assignon', 36500, 2029, 480000], ['Tiago Tomás', 46200, 2029, 720000],
  // ger-union
  ['Andrej Ilić', 27000, 2027, 420000], ['Felix Uduokhai', 28800, 2028, 380000], ['Emmanuel Latte Lath', 53800, null], ['Linus Güther', null, 2028],
  // ger-werder
  ['Marco Friedl', 25000, 2028, 320000], ['Niklas Stark', 26500, 2028, 270000], ['Mitchell Weiser', 38500, 2027, 400000],
  ['Senne Lynen', 22500, 2027, 290000], ['Jens Stage', 12500, 2027, 160000], ['Youri Regeer', null, 2029], ['Mick Schmetgens', null, 2029],
  // ger-wolfsburg
  ['Joakim Mæhle', 71200, 2027, 300000], ['Mattias Svanberg', 53800, 2027, 700000], ['Fabian Reese', null, 2030],
  // ita-atalanta
  ['Marco Carnesecchi', 28800, 2028, 300000], ['Isak Hien', 43300, 2028, 450000], ['Raoul Bellanova', 63500, 2029, 820000],
  ['Charles De Ketelaere', 88500, 2028, 930000], ['Kamaldeen Sulemana', 57000, 2029, 740000], ['Gianluca Scamacca', 112000, 2027, 1250000],
  ['Nikola Krstović', 59600, 2030, 930000], ['Relja Obric', null, 2028],
  // ita-bologna
  ['Juan Miranda', 53500, 2027, 250000], ['Lewis Ferguson', 25000, 2028, 450000], ['Riccardo Orsolini', 77000, 2031, 960000],
  ['Artem Dovbyk', 105700, null], ['Arthur Theate', 72000, null], ['Federico Bernardeschi', 63500, 2027, 250000], ['Samuel Mbangula', 38500, null],
  ['Torbjørn Heggem', 19600, 2029, 250000], ['Eivind Helland', 14200, 2030, 190000], ['Mikel Amondarain', null, 2031],
  // ita-cagliari
  ['Harry Winks', 53800, 2028, 450000], ['Elia Caprile', 27100, 2029, 350000], ['Yerry Mina', 37000, 2028, 580000],
  ['M\'Bala Nzola', 24000, 2027, 350000], ['Juan Rodríguez', 10800, 2030, 140000], ['Alessandro Romano', null, 2027], ['Raphael Kofler', null, 2027],
  ['Joseph Liteta', 5400, 2030, 70000], ['Yael Trepy', 5400, 2030, 70000],
  // ita-como
  ['Robert Sánchez', 87500, null], ['Trevoh Chalobah', 127000, 2031, 960000], ['Luis Milla', 35700, 2029, 250000], ['Jean Butez', 17000, 2028, 150000],
  ['Marc-Oliver Kempf', 49400, 2029, 370000], ['Álex Valle', 10800, 2029, 140000], ['Maximo Perrone', 36500, 2029, 100000],
  ['Nico Paz', 17900, 2028, 280000], ['Jesús Rodríguez', 21300, 2030, 280000], ['Assane Diao', 19200, 2029, 150000], ['Moise Kean', 175000, null],
  ['Samuele Ricci', 77000, 2029], ['Yan Couto', 96200, null],
  // ita-cremonese
  ['Federico Baschirotto', 35600, 2028, 460000], ['Federico Bonazzoli', 35600, 2028, 460000],
  // ita-fiorentina
  ['Beto', 72000, 2030, 960000], ['Franco Mastantuono', 61500, null], ['David de Gea', 105700, 2028, 930000], ['Luca Ranieri', 42300, 2028, 250000],
  ['Dodô', 38500, 2027, 350000], ['Nicolò Fagioli', 63500, 2028, 200000], ['Mateo Pellegrino', 53800, 2031], ['Pedro Gonçalves', 75000, null],
  ['João Mário', 53800, null], ['Álex Jiménez', 42300, 2027], ['Viery', 42300, 2031, 520000], ['Alieu Njie', 10500, 2027],
  // ita-frosinone
  ['Romano Schmid', 18500, 2030, 150000], ['Matteo Cichella', 2500, 2027, 40000], ['Seydou Fini', 7100, 2027, 90000], ['Wisdom Amey', null, 2027],
  // ita-genoa
  ['Milutin Osmajić', 12500, 2029, 250000], ['Djibril Sow', 72000, 2030, 960000], ['Johan Vásquez', 24600, 2028, 320000],
  ['Morten Frendrup', 19800, 2028, 260000], ['Vitinha', 64500, 2028, 990000], ['Ethan Meichtry', null, 2030], ['Alexsandro Amorim', 8800, 2030, 120000],
  ['Samuel Wiafe', null, 2030], ['David Puczka', null, 2031],
  // ita-inter
  ['Curtis Jones', 123000, 2031, 960000], ['John Stones', 142000, 2028, 1800000], ['Djed Spence', 105700, 2031, 960000],
  ['Josep Martínez', 53500, 2029, 150000], ['Alessandro Bastoni', 177000, 2028, 1800000], ['Yann Bisseck', 105700, 2031, 960000],
  ['Federico Dimarco', 142000, 2028, 1200000], ['Carlos Augusto', 53500, 2028, 250000], ['Hakan Çalhanoğlu', 215000, 2027, 1800000],
  ['Nicolò Barella', 230000, 2029, 1500000], ['Henrikh Mkhitaryan', 71200, 2027, 550000], ['Petar Sučić', 53500, 2030, 420000],
  ['Piotr Zieliński', 161500, 2028, 1800000], ['Lautaro Martínez', 320000, 2029, 3700000], ['Marcus Thuram', 145000, 2028, 1000000],
  ['Ange-Yoan Bonny', 71200, 2030, 560000], ['Pio Esposito', 88500, 2032, 960000], ['Ivan Provedel', 53800, 2029, 960000],
  ['Aleksandar Stankovic', 53500, 2031, 250000], ['Matteo Lavelli', null, 2027],
  // ita-juventus
  ['Guglielmo Vicario', 87500, null], ['Pape Matar Sarr', 102000, 2030], ['Jhon Lucumí', 88500, 2030, 960000], ['Gleison Bremer', 177000, 2029, 1860000],
  ['Federico Gatti', 88500, 2030, 9300000], ['Pierre Kalulu', 85000, 2029, 880000], ['Lloyd Kelly', 44000, 2029, 580000],
  ['Andrea Cambiaso', 86500, 2029, 1000000], ['Juan Cabal', 46200, 2029, 480000], ['Manuel Locatelli', 142000, 2030, 1900000],
  ['Khéphren Thuram', 88500, 2029, 930000], ['Teun Koopmeiners', 110000, 2029, 930000], ['Weston McKennie', 148200, 2030, 1860000],
  ['Kenan Yıldız', 215300, 2030, 1340000], ['Francisco Conceição', 88500, 2030, 1900000], ['Zeki Çelik', 121000, 2029, 760000],
  ['Kamil Grabara', 61500, null], ['Jérémie Boga', 88500, 2029, 600000], ['Nick Woltemade', 153800, null], ['Daniele Rugani', 63500, 2028, 370000],
  ['Edon Zhegrova', 88500, 2030, 1000000], ['Jeff Ekhator', 46200, 2031, 1300000], ['Kerim Alajbegović', 107000, 2031],
  ['Randal Kolo Muani', 177000, 2031],
  // ita-lazio
  ['Albert Guðmundsson', 77000, null], ['Davide Frattesi', 105700, null], ['Nuno Tavares', 71200, 2029, 370000], ['Nicolò Rovella', 71200, 2028, 300000],
  ['Mattia Zaccagni', 112000, 2029, 930000], ['Gustav Isaksen', 36900, 2028, 480000], ['Mattéo Cancellieri', 28500, 2027, 370000],
  ['Andrea Pinamonti', 72000, 2031], ['Diogo Leite', 12500, 2029, 350000], ['Danilho Doekhi', 24000, 2029, 250000], ['Josip Šutalo', 38500, null],
  ['Edoardo Motta', 5400, 2030, 70000],
  // ita-lecce
  ['Wladimiro Falcone', 25000, 2028, 390000], ['Kialonda Gaspar', 11300, 2027, 150000], ['Lameck Banda', null, 2027], ['Willem Geubbels', 36000, 2030],
  ['Tiago Gabriel', 6300, 2027, 80000], ['Olaf Gorter', null, 2029], ['Elijah Scott', null, 2027],
  // ita-milan
  ['Mario Gila', 160000, 2031, 1860000], ['Mike Maignan', 177000, 2031, 5200000], ['Fikayo Tomori', 88000, 2028, 1150000],
  ['Strahinja Pavlović', 60000, 2028, 550000], ['Matteo Gabbia', 63000, 2029, 660000], ['Koni De Winter', 71200, 2030, 560000],
  ['Pervis Estupiñán', 72000, 2030, 930000], ['Luka Modrić', 125000, 2027, 930000], ['Ruben Loftus-Cheek', 105000, 2027, 930000],
  ['Ardon Jashari', 86500, 2030, 680000], ['Christian Pulisic', 100000, 2027, 1300000], ['Gonçalo Ramos', 177000, 2031],
  ['Diego Moreira', 105700, 2031, 960000], ['Adrien Rabiot', 177000, 2028, 1900000], ['Alphadjo Cisse', 35700, 2030, 370000],
  ['Francesco Camarda', 35800, 2031, 370000], ['Samuel Chukwueze', null, 2028], ['Warren Bondo', null, 2029], ['Omari Hutchinson', 105700, null, 960000],
  // ita-napoli
  ['Sam Beukema', 88900, 2030, 690000], ['Giovane', 42300, 2030, 370000], ['Alex Meret', 88500, 2027, 930000],
  ['Vanja Milinković-Savić', 60500, 2030, 400000], ['Alessandro Buongiorno', 88500, 2029, 930000, 70000000], ['Amir Rrahmani', 61700, 2027, 800000],
  ['Giovanni Di Lorenzo', 105800, 2030, 930000], ['Leonardo Spinazzola', 64000, 2028, 960000], ['Mathías Olivera', 71000, 2030, 500000],
  ['Stanislav Lobotka', 70000, 2027, 730000], ['Frank Anguissa', 67500, 2027, 930000], ['Scott McTominay', 105700, 2028, 930000],
  ['Kevin De Bruyne', 213000, 2027, 2600000], ['Matteo Politano', 105700, 2028, 960000], ['David Neres', 105700, 2028, 930000],
  ['Noa Lang', 100000, 2030, 930000], ['Rasmus Højlund', 177000, 2030, 2760000], ['Benoît Badiashile', 100000, null],
  ['Alisson Santos', 65300, 2030, 1000000], ['Luca Marianucci', 35800, 2032, 280000], ['Rafa Marín', 42700, 2029, 550000],
  // ita-palermo
  ['Joel Pohjanpalo', null, 2029],
  // ita-parma
  ['Adrián Bernabé', 19800, 2027, 260000], ['Mandela Keita', 26700, 2029, 350000], ['Simone Lontani', null, 2030],
  ['Sascha Britschgi', 2500, 2030, 30000], ['Giovanni Daffara', null, 2031], ['Benjamin Cremaschi', null, 2031],
  // ita-roma
  ['Nahuel Molina', 100000, 2030, 550000], ['Marten de Roon', 72000, 2028, 250000], ['Santiago Castro', 77000, 2031],
  ['Mile Svilar', 123000, 2030, 960000], ['Gianluca Mancini', 123000, 2029, 960000], ['Evan Ndicka', 100000, 2028, 1050000],
  ['Mario Hermoso', 145000, 2027, 1000000], ['Bryan Cristante', 123000, 2028, 960000], ['Manu Koné', 100000, 2029, 350000],
  ['Lorenzo Pellegrini', 88500, 2027, 960000], ['Paulo Dybala', 88500, 2027, 1900000], ['Matías Soulé', 71200, 2029, 930000],
  ['Konstantinos Koulierakis', 55700, 2031, 960000], ['Leonardo Balerdi', 81000, 2028], ['Rodrigo Mora', 71200, 2031, 960000],
  ['Daniele Ghilardi', 35500, 2030, 460000], ['Devis Vásquez', 13500, 2027, 80000], ['Donyell Malen', 162500, 2030, 1010000],
  ['Wesley França', 88500, 2030, 740000], ['Emanuele Lulli', 10500, 2027, 350000],
  // ita-sampdoria
  ['Yari Verschaeren', null, 2029],
  // ita-sassuolo
  ['Kristian Thorstvedt', 14800, 2027, 190000], ['Domenico Berardi', 105700, 2030, 1650000], ['Rafa Obrador', 14400, null],
  ['Luca Lipani', 3300, 2028, 40000], ['Vasilije Adzic', 17800, 2027],
  // ita-torino
  ['Pietro Comuzzo', 35500, null], ['Rolando Mandragora', 53800, 2029, 350000], ['Saúl Coco', 35600, 2029, 460000],
  ['Marcus Pedersen', 25000, 2027, 320000], ['Nikola Vlašić', 53500, 2027, 900000], ['Ché Adams', 71200, 2027, 200000], ['Giovanni Simeone', null, 2028],
  ['Duván Zapata', 96000, 2027, 250000], ['Lucas Perri', 57700, null], ['Alessio Cacciamani', 25700, 2031, 440000], ['Niccolò Fortini', 3600, 2027],
  ['Diego Mascardi', null, 2031],
  // ita-udinese
  ['David Alaba', 72000, 2027, 370000], ['Maduka Okoye', 17300, 2028, 220000], ['Jesper Karlström', 35600, 2028, 460000],
  ['Jakub Piotrowski', 21300, 2029, 280000], ['Keinan Davis', 36900, 2031, 480000], ['Nicolò Zaniolo', 64000, 2029, 370000],
  ['Alessandro Zanoli', 17900, 2029, 230000], ['Lennon Miller', 14200, 2030, 190000], ['Matteo Palma', 14200, 2031, 190000],
  ['Juan David Arizala', 7100, 2030, 90000],
  // ita-venezia
  ['Lorenzo Montipò', 18500, 2028], ['Matías Moreno', 23000, 2027], ['Toni Fernández', 10000, 2027], ['Rufai Mohammed', null, 2027],
  // ita-verona
  ['Suat Serdar', 39400, 2028, 510000],
  // ksa-ahli
  ['Francisco Trincão', 230000, 2030], ['Édouard Mendy', null, 2028], ['Roger Ibañez', 192300, 2027, 2500000], ['Galeno', 200000, 2028, 100000],
  ['Ivan Toney', 450000, 2028, 6000000], ['Eduard Spertsyan', 48000, 2029, 1000000], ['Valentin Atangana', 57700, 2028, 1000000],
  ['Matheus Gonçalves', null, 2027],
  // ksa-diriyah
  ['Darwin Núñez', 288000, 2029, 2500000], ['Enzo Millot', 192300, 2028, 1500000],
  // ksa-ettifaq
  ['Moussa Dembélé', 67300, 2027, 1050000],
  // ksa-hilal
  ['Gabriel Martinelli', 385000, 2030, 2500000], ['Ollie Watkins', 288000, 2029, 5000000], ['Crysencio Summerville', 325000, 2030],
  ['Yassine Bounou', 192000, 2028, 2500000], ['Theo Hernández', 394000, 2028, 3000000], ['Rúben Neves', null, 2029],
  ['Sergej Milinković-Savić', 480000, 2028, 5000000], ['Karim Benzema', 1923000, 2027, 50000000], ['Mohamed Kader Meïté', 96500, 2029, 1000000],
  // ksa-ittihad
  ['Richard Ríos', 75000, 2030], ['Youssef En-Nesyri', 288500, 2028, 3800000], ['Houssem Aouar', 115000, 2028, 1200000],
  ['Steven Bergwijn', 173000, 2027, 1400000], ['Roger Fernandes', 69200, 2029, 1000000], ['Dion Lopy', 48000, 2030, 1000000],
  ['George Ilenikhena', 120000, 2029, 1560000], ['Jan-Carlo Simic', 105700, 2029],
  // ksa-nassr
  ['Bento', 115000, 2028, 1500000], ['Mohamed Simakan', 265000, 2029, 1300000], ['Kingsley Coman', 385000, 2028, 5000000],
  ['Sadio Mané', 769000, 2027, 12000000], ['João Félix', 337000, 2027, 5250000], ['Cristiano Ronaldo', 3850000, 2027, 40000000],
  ['Samu Costa', 96200, 2030], ['Ângelo Gabriel', 70000, 2029, 1300000],
  // ksa-qadsiah
  ['Julián Quiñones', null, 2029],
  // ksa-shabab
  ['Yannick Carrasco', 250000, 2027, 3900000],
  // mex-america
  ['Santiago Bueno', 47900, 2028, 300000], ['Raphael Veiga', null, 2029],
  // mex-monterrey
  ['Esteban Andrada', null, 2027], ['Lucas Ocampos', null, 2027],
  // ned-ajax
  ['Simon Adingra', 46200, null], ['Marc-André ter Stegen', 38800, null, 1500000], ['Daley Blind', 38500, 2027, 350000],
  ['Viktor Tsygankov', 48000, 2029, 350000], ['Sofyan Amrabat', 48000, 2028, 350000], ['Julian Brandt', 48000, 2029, 1700000],
  ['Thilo Kehrer', 67300, null], ['Caio Henrique', 38500, 2030, 450000], ['Youri Baas', 14500, 2028, 190000], ['Lucas Rosa', 9600, 2029, 150000],
  ['Davy Klaassen', 34600, 2027, 360000], ['Steven Berghuis', 57700, 2027, 750000], ['Oliver Edvardsen', 19800, 2028, 250000],
  ['Kasper Dolberg', 48000, 2029, 750000], ['Tolu Arokodare', 44200, null], ['Abdoulaye Camara', 3700, 2029, 50000], ['Gastón Ávila', null, 2028],
  ['Jofre Torrents', 11500, 2030, 250000], ['Marcos Leonardo', 75000, 2031, 1100000], ['Viktor Tsyhankov', null, 2029],
  ['Jorthy Mokio', 15000, 2031, 200000], ['Abdellah Ouazane', null, 2028], ['Aaron Bouwman', 7700, 2030, 100000],
  // ned-az
  ['Rome-Jayden Owusu-Oduro', 6700, 2030, 90000], ['Wouter Goes', 6900, 2028, 90000], ['Peer Koopmeiners', 7700, 2028, 100000],
  ['Elijah Dijkstra', 7700, 2029, 100000], ['Ayoub Oufkir', 5800, 2030, 80000], ['Bendegúz Kovács', null, 2029], ['Kees Smit', 3500, 2028, 50000],
  // ned-feyenoord
  ['Thomas Beelen', 15000, 2028, 200000], ['Gijs Smal', 18800, 2028, 250000], ['Sem Steijn', 28800, 2029, 450000],
  ['Anis Hadj Moussa', 15000, 2030, 200000], ['Charles Vanhoutte', 16500, 2030, 150000], ['Gjivai Zechiël', null, 2029],
  ['Gonçalo Borges', 19200, 2029, 300000], ['Jordan Bos', 16900, 2029, 220000], ['Luciano Valente', 15300, 2029, 200000],
  ['Mats Deijl', 15000, 2028, 200000], ['Stephano Carrillo', null, 2029], ['Tsuyoshi Watanabe', 16900, 2029, 260000],
  ['Givairo Read', 5800, 2029, 80000], ['Thijs Kraaijeveld', 5800, 2028, 80000], ['Shaqueel Van Persie', null, 2028],
  // ned-nec
  ['Almugera Kabar', 14400, 2027],
  // ned-psv
  ['Sven Mijnans', 42300, 2031, 300000], ['Matej Kovář', null, 2030], ['Jerdy Schouten', 45200, 2030, 470000], ['Armando Obispo', 13500, 2027, 100000],
  ['Ryan Flamingo', 28800, 2029, 300000], ['Mauro Júnior', 15000, 2029, 120000], ['Sergiño Dest', 57700, 2028, 900000],
  ['Guus Til', 45200, 2028, 470000], ['Ricardo Pepi', 35100, 2030, 230000], ['Adamo Nagalo', 15000, 2028, 120000], ['Ayoni Santos', 6700, 2031, 150000],
  ['Dennis Man', 57700, 2029, 250000], ['Filip Kostić', null, 2028], ['Kiliann Sildillia', 13400, 2030, 180000], ['Kodai Sano', 25000, 2031, 350000],
  ['Nick Olij', 13300, 2029, 170000], ['Ruben van Bommel', 16300, 2030, 260000], ['Sami Ouaissa', 18000, 2031, 350000],
  ['Yarek Gasiorowski', 19200, 2030, 300000], ['Esmir Bajraktarevic', 6700, 2030, 40000],
  // ned-twente
  ['Wout Weghorst', null, 2028], ['Lars Unnerstall', 6900, 2027, 90000], ['Ruud Nijstad', 1200, 2027, 20000],
  ['Lucas Vennegoor Of Hesselink', 1300, 2028, 20000],
  // ned-utrecht
  ['Vasilios Barkas', 9400, 2028, 120000], ['Yoann Cathline', 9400, 2029, 120000], ['Noah Ohio', 14400, 2027, 220000],
  ['Adrian Blake', 2900, 2027, 40000], ['Marius Broholm', 16500, 2027], ['Kevin Paredes', 14400, 2027, 60000],
  // por-benfica
  ['Clément Lenglet', 75000, 2028, 600000], ['Alessandro Circati', null, 2031], ['Anatoliy Trubin', 75000, 2028, 1170000],
  ['Tomás Araújo', 57700, 2031, 700000], ['Samuel Dahl', 38500, 2029, 400000], ['Fredrik Aursnes', 57700, 2029, 250000],
  ['Georgiy Sudakov', 23000, 2029, 300000], ['Andreas Schjelderup', 6700, 2028, 40000], ['Vangelis Pavlidis', 52700, 2029, 820000],
  ['Dodi Lukébakio', 57700, 2030, 900000], ['João Palhinha', null, 2030], ['Gianluca Prestianni', 19800, 2029, 120000, 100000000],
  // por-braga
  ['Ricardo Horta', 20000, 2028, 260000, 30000000], ['Diego Rodrigues', 4800, 2027, 30000],
  // por-gilvicente
  ['Gil Martins', 4800, 2028, 60000],
  // por-porto
  ['Santiago Giménez', 77000, 2029, 930000], ['Diogo Costa', 38500, 2027, 500000], ['Jan Bednarek', 67300, 2029, 1050000],
  ['Nehuén Pérez', 34500, 2029, 360000], ['Jakub Kiwior', 67300, 2030, 1050000], ['Alberto Costa', 34500, 2030, 450000],
  ['Francisco Moura', 20000, 2029, 120000, 60000000], ['Alan Varela', 38500, 2030, 500000], ['Victor Froholdt', 14500, 2030, 110000],
  ['Gabri Veiga', 57700, 2030, 750000], ['William Gomes', 12500, 2029, 100000], ['Samu Aghehowa', 34500, 2029, 450000, 100000000],
  ['Borja Sainz', 26300, 2030, 270000], ['Gabriel Veron', null, 2027], ['Hwang In-beom', null, 2029], ['João Costa', 9600, 2030, 80000],
  ['Pablo Rosario', 23000, 2029, 140000], ['Vasco Sousa', null, 2030], ['Martim Fernandes', null, 2028],
  // por-sporting
  ['Rodrigo Zalazar', 53800, 2031, 550000, 80000000], ['Rui Silva', 20000, 2028, 210000], ['Gonçalo Inácio', 34600, 2028, 540000],
  ['Zeno Debast', 20000, 2029, 210000], ['Ivan Fresneda', 27000, 2028, 350000], ['Maximiliano Araújo', 23000, 2029, 240000],
  ['Geny Catamo', 7700, 2028, 60000, 60000000], ['Fotis Ioannidis', 30700, 2030, 250000], ['Kaique Pereira', null, 2031, null, 80000000],
  ['Sergi Altimira', 50000, 2031, 780000], ['Luis Guilherme', null, 2030, null, 80000000],
  // por-vitoria
  ['Charles', 3500, 2027, 50000], ['Oumar Camara', 1300, 2029, 20000], ['Miguel Nogueira', 1700, 2028, 20000], ['Matija Mitrovic', 5400, 2029, 70000],
  // sco-aberdeen
  ['Kevin Nisbet', 12000, 2028, 190000], ['Findlay Marshall', null, 2028], ['Tony Yogane', 3600, 2030, 40000], ['Mitchel Frame', 3000, 2029, 30000],
  // sco-celtic
  ['Cameron Carter-Vickers', 44300, 2029, 690000], ['Liam Scales', 18000, 2028, 190000], ['Alistair Johnston', 29900, 2029, 230000],
  ['Kieran Tierney', 59900, 2030, 930000], ['Callum McGregor', 44300, 2028, 690000], ['Benjamin Nygren', 29900, 2029, 390000],
  ['Callum Osmand', 3000, 2029, 160000],
  // sco-rangers
  ['Lawrence Shankland', 35900, 2028, 300000], ['Nicolas Raskin', 18000, 2027, 140000], ['Findlay Curtis', 12000, 2027, 30000],
  ['Kosta Nedeljkovic', 12000, 2027],
  // tur-basaksehir
  ['Muhammed Şengezer', 14400, 2028, 190000], ['Saba Kharebashvili', null, 2030], ['Hamza Güreler', 9600, 2028, 130000], ['Deniz Dilmen', null, 2027],
  // tur-besiktas
  ['Leandro Trossard', 192000, 2029], ['Emmanuel Agbadou', 73000, 2030, 760000], ['Dušan Vlahović', 192300, 2029, 3500000],
  ['Wilfred Ndidi', 66500, 2028, 1040000], ['Orkun Kökçü', 120000, 2030, 1880000], ['Rafa Silva', 144500, 2027, 2250000],
  ['Milot Rashica', 48000, 2027, 300000], ['Ilhan Fakili', 12500, 2030, 350000], ['Taylan Bulut', 19200, 2030, 250000],
  // tur-corum
  ['Mohamed Diomande', 25000, 2029, 450000], ['Ermin Mahmic', 24000, 2029, 450000],
  // tur-fenerbahce
  ['Nathan Aké', 134000, 2029, 1500000], ['Vedat Muriqi', 96200, 2029, 1500000], ['Matteo Guendouzi', null, 2030],
  ['Romelu Lukaku', 119200, 2027, 1350000], ['Mason Greenwood', 192300, 2030, 2500000], ['Mert Günok', 36200, 2028, 470000],
  ['Ederson', 192300, 2028, 2500000], ['Milan Škriniar', 215300, 2029, 3360000], ['Nélson Semedo', 96200, 2028, 3600000],
  ['Archie Brown', 36200, 2028, 560000], ['İsmail Yüksek', 12100, 2028, 130000], ['Marco Asensio', 265300, 2028, 3450000],
  ['Kerem Aktürkoğlu', 107700, 2029, 1400000], ['N\'Golo Kanté', 211000, 2028, 5760000], ['Bartuğ Elmaz', 3700, 2028, 50000], ['Emre Demir', null, 2027],
  ['Kojo Peprah Oppong', 36500, 2030, 350000], ['Ognjen Mimović', null, 2029], ['Rodrigo Becão', 44300, 2027, 460000],
  ['Tarık Çetin', 7300, 2029, 100000], ['İrfan Can Eğribayat', 4800, 2027, 60000], ['İrfan Can Kahveci', 36200, 2028, 280000],
  // tur-galatasaray
  ['Lesley Ugochukwu', 66300, null], ['Rafael Leão', 240000, 2030, 1250000], ['El Chadaille Bitshiabu', 54800, 2029, 450000],
  ['Uğurcan Çakır', 55800, 2030, 870000], ['Davinson Sánchez', 107700, 2029, 1400000], ['Abdülkerim Bardakcı', 60200, 2027, 470000],
  ['Wilfried Singo', 115400, 2030, 1800000], ['Roland Sallai', 60200, 2028, 620000], ['Lucas Torreira', 80000, 2028, 620000],
  ['İlkay Gündoğan', 107700, 2027, 1680000], ['Gabriel Sara', 66300, 2029, 860000], ['Yunus Akgün', 60200, 2029, 630000],
  ['Barış Alper Yılmaz', 72100, 2028, 3750000], ['Leroy Sané', 215300, 2028, 3750000], ['Victor Osimhen', 360000, 2029, 2000000],
  ['Eyüp Aydın', 7700, 2027, 60000], ['Halil Dervişoğlu', 38500, 2027, 300000], ['Jankat Yılmaz', 2900, 2027, 40000],
  ['Renato Nhaga', 14500, 2030, 150000],
  // tur-trabzon
  ['Mohamed Salah', 410000, 2028], ['André Onana', 138500, null, 800000], ['Stefan Savić', 60000, 2027, 1900000], ['Paul Onuachu', 48000, 2028, 750000],
  ['Fabinho', 170000, 2028, 1500000], ['Cihan Canak', 15000, 2027, 90000],
  // usa-atlanta
  ['Miguel Almirón', 106300, 2027, 1660000], ['Luke Brennan', 2200, 2027],
  // usa-austin
  ['Facundo Torres', 77600, 2030], ['Micah Burton', 2200, 2027, 10000], ['Ervin Torres', 1500, 2028, 20000],
  // usa-charlotte
  ['Kristijan Kahlina', 13600, null, 40000], ['Pep Biel', 48700, 2027, 220000], ['Jack Neeley', 2500, null], ['Morrison Agyemang', 4200, 2029, 20000],
  // usa-cincinnati
  ['Roman Celentano', 9200, 2027, 40000], ['Evander', 56200, 2027, 1400000], ['Kévin Denkey', 66700, 2028, 10000],
  ['Kristian Fletcher', 2000, null, 10000], ['Stefan Chirila', 2000, 2028, 10000],
  // usa-columbus
  ['Wessam Abou Ali', 31600, 2027, 330000], ['Taha Habroune', 1800, 2027, 10000],
  // usa-galaxy
  ['Sergi Roberto', null, 2028], ['Riqui Puig', 89900, 2027, 610000], ['Marco Reus', 10600, 2027, 270000], ['Riley Dalgado', 1500, 2027],
  // usa-lafc
  ['Hugo Lloris', 12300, null, 160000], ['Son Heung-min', 195800, 2027, 3050000], ['Denis Bouanga', 65100, 2027, 1020000],
  ['Jude Terry', 1400, 2027, 10000],
  // usa-miami
  ['Casemiro', 296600, 2027], ['Óscar Ustari', 12200, null, 190000], ['Rodrigo De Paul', 170000, 2029], ['Lionel Messi', 497400, 2028, 45630000],
  ['Tadeo Allende', 17600, 2030, 270000], ['Germán Berterame', 49100, 2029, 930000], ['Micael', 13200, null, 130000],
  ['Israel Boatwright', 1900, null, 20000], ['Tyler Hall', 3200, 2027, 30000],
  // usa-minnesota
  ['Kieran Chandler', 1500, null],
  // usa-nashville
  ['Hany Mukhtar', 94900, null], ['Sam Surridge', 104000, 2028], ['Reed Baker-Whiting', 4800, 2028, 10000], ['Matthew Corcoran', 2000, 2027, 20000],
  // usa-nyrb
  ['Emil Forsberg', 94900, null, 580000], ['Julián Bazán', 4800, 2028, 30000], ['Nehuen Benedetti', 2800, 2029, 30000],
  ['Rafael Mosquera', 1500, 2028, 10000],
  // usa-orlando
  ['Antoine Griezmann', 203500, 2028, 3100000], ['Martín Ojeda', 18100, null, 70000], ['Zakaria Taifi', 1400, null, 10000],
  // usa-philadelphia
  ['Andre Blake', 17600, null, 170000], ['Kai Wagner', null, 2029], ['Ezekiel Alladoh', 7900, 2028, 80000], ['Andrew Rick', 2000, 2028, 10000],
  ['Frankie Westfield', 2000, 2028, 10000],
  // usa-portland
  ['Diego Chará', 6800, null], ['David Da Costa', 60200, 2028], ['Sawyer Jura', 1500, 2027],
  // usa-seattle
  ['Stefan Frei', 6400, 2027, 20000], ['Albert Rusnák', 47100, null], ['Jordan Morris', 41500, 2027, 10000], ['Stuart Hawkins', 2000, null, 10000],
  ['Sebastian Gomez', 1500, 2029, 10000],
  // usa-toronto
  ['Josh Sargent', 92200, 2031], ['Lazar Stefanovic', 2000, 2028, 10000], ['Richard Chukwu', null, 2030], ['Antone Bossenberry', null, 2029],
  // usa-vancouver
  ['Yohei Takaoka', 13600, 2027, 60000], ['Thomas Müller', 90300, null], ['Ryan Gauld', 61400, 2027, 160000], ['Brian White', 18700, 2027],
  ['Tate Johnson', 1500, 2027], ['Bruno Caicedo', 6800, 2029, 40000], ['Jeevan Badwal', 2000, 2027],
];
