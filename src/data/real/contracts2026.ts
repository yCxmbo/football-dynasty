/* Real contracts for 2026/27, compiled in November 2026 from public sources.
   - Wages and contract ends: SalaryLeaks club salary tables (salaryleaks.com/football), which compile figures from published
     reports (journalists such as David Ornstein, Matt Law, Sami Mokbel; club wage bills in UEFA's financial reports).
     Weekly base wage, gross, before bonuses; pounds and dollars converted at SalaryLeaks' rates (1 GBP = 1.1975 EUR,
     1 GBP = 1.3122 USD). A player SalaryLeaks lists at another club than these squads, or by a name two players share,
     was left out; a loanee listed at his loan club gets that wage but no end year (it may be the loan's).
   - Contract ends only, where SalaryLeaks has none (Brazil, Argentina, Mexico, Belgium and others): the player's Wikipedia
     article in English or the club's language, the latest contract in the section about his current club.
   Anyone not listed keeps the game's estimate (from ability and club). It may contain mistakes. */

/** State-backed clubs whose owners carry the wage bill, euros a week booked as sponsorship: Saudi Arabia's PIF clubs
    (Al-Hilal, Al-Nassr, Al-Ittihad, Al-Ahli) and Aramco's Al-Qadsiah, enough to keep their real wages at 80% of income. */
export const OWNER_FUNDING: Record<string, number> = {
  'ksa-hilal': 5_040_000, 'ksa-nassr': 6_990_000, 'ksa-ittihad': 270_000, 'ksa-ahli': 1_150_000, 'ksa-qadsiah': 750_000,
};

/** [player, weekly base wage in euros or null, the year the contract ends (in June) or null]. A name two players share has the nationality: "Luis Suárez (URU)". */
export const CONTRACTS: Array<[string, number | null, number | null]> = [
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
  ['Brandon Mechele', null, 2027], ['Joel Ordóñez', null, 2029], ['Hans Vanaken', null, 2027], ['Nicolò Tresoldi', null, 2029],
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
  ['Ruan Pablo', null, 2027],
  // bra-botafogo
  ['Arthur Cabral', null, 2029],
  // bra-corinthians
  ['Rodrigo Garro', null, 2028], ['Yuri Alberto', null, 2030], ['Breno Bidon', null, 2029], ['Dieguinho', null, 2030], ['Gui Negão', null, 2030],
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
  ['Luis Osorio', null, 2030],
  // bra-vasco
  ['Ramon Rique', null, 2031],
  // eng-arsenal
  ['David Raya', 143700, 2028], ['William Saliba', 299400, 2030], ['Gabriel Magalhães', 239500, 2029], ['Jurriën Timber', 107800, 2028],
  ['Riccardo Calafiori', 125700, 2029], ['Ben White', 179600, 2028], ['Declan Rice', 299400, 2028], ['Martin Zubimendi', 119800, 2030],
  ['Martin Ødegaard', 263400, 2028], ['Mikel Merino', 125700, 2028], ['Bukayo Saka', 359200, 2030], ['Kai Havertz', 329300, 2028],
  ['Viktor Gyökeres', 239500, 2030], ['Noni Madueke', 119800, 2030], ['Myles Lewis-Skelly', 47900, 2030], ['Kepa Arrizabalaga', 89800, 2028],
  ['Ezri Konsa', 179600, 2030], ['Illan Meslier', 47900, 2028], ['Bruno Guimarães', 299400, 2031], ['Piero Hincapié', 119800, 2029],
  ['Christos Tzolis', 71800, 2031], ['Eberechi Eze', 209600, 2030], ['Cristhian Mosquera', 83800, 2030], ['Max Dowman', 400, 2027],
  // eng-astonvilla
  ['Pau Torres', 119800, 2028], ['Matty Cash', 119800, 2029], ['Boubacar Kamara', 179600, 2030], ['Amadou Onana', 167600, 2029],
  ['John McGinn', 155700, 2028], ['Aaron Wan-Bissaka', 119800, null], ['João Gomes', 179600, 2031], ['Taylor Harwood-Bellis', 59900, 2031],
  ['Matteo Ruggeri', 99000, 2031], ['Leon Goretzka', 179600, 2029], ['Nicolas Jackson', 155700, 2031], ['Marco Bizot', 47900, 2027],
  ['Tammy Abraham', 137700, 2030], ['Brian Madjo', 12000, 2032], ['Emiliano Buendía', 71800, 2027], ['Fletcher Boyd', 1800, 2028],
  ['Ibrahim Mbaye', 59900, 2031], ['Johan Manzambi', 95800, 2032], ['Alejandro Garnacho', 107800, null],
  // eng-birmingham
  ['Christoph Klarer', 29900, 2029], ['Tomoki Iwata', 15000, 2027], ['Jay Stansfield', 15000, 2031], ['Carlos Vicente', 59900, 2029],
  ['Marvin Ducksch', 29900, 2028],
  // eng-bournemouth
  ['Đorđe Petrović', 59900, 2030], ['Adam Smith', 47900, 2027], ['Tyler Adams', 71800, 2028], ['Ryan Christie', 83800, 2027],
  ['Marcus Tavernier', 77800, 2029], ['Justin Kluivert', 95800, 2028], ['Michele Di Gregorio', 77800, null], ['António Silva', 71800, 2031],
  ['Alex Tóth', 41900, 2031], ['Amine Adli', 83800, 2030], ['Bafodé Diakité', 71800, 2030], ['Ben Doak', 41900, 2030],
  ['Veljko Milosavljević', 29900, 2030], ['Álvaro Rodríguez', 53900, 2030],
  // eng-brentford
  ['Caoimhín Kelleher', 41900, 2030], ['Nathan Collins', 59900, 2029], ['Sepp van den Berg', 24000, 2029], ['Kristoffer Ajer', 59900, 2030],
  ['Aaron Hickey', 83800, 2028], ['Michael Kayode', 59900, 2030], ['Mikkel Damsgaard', 89800, 2030], ['Kevin Schade', 29900, 2028],
  ['Keane Lewis-Potter', 59900, 2031], ['Igor Thiago', 89800, 2031], ['Jaidon Anthony', 71800, 2030], ['Callum Wilson', 53900, 2027],
  ['Antoni Milambo', 47900, 2030], ['Dango Ouattara', 65900, 2030], ['Jannik Schuster', 41900, 2031],
  // eng-brighton
  ['Bart Verbruggen', 59900, 2028], ['Lewis Dunk', 101800, 2027], ['Ferdi Kadıoğlu', 104800, 2028], ['Mats Wieffer', 71800, 2029],
  ['Yasin Ayari', 12000, 2027], ['Kaoru Mitoma', 95800, 2027], ['Yankuba Minteh', 47900, 2028], ['Georginio Rutter', 95800, 2028],
  ['Pascal Struijk', 89800, 2031], ['Evan Ferguson', null, 2028], ['Pascal Groß', 83800, 2027], ['Luka Vušković', 53900, 2031],
  ['Matt O\'Riley', null, 2029], ['Promise David', 47900, 2029], ['Charalambos Kostoulas', 47900, 2030], ['Malick Yalcouyé', null, 2029],
  // eng-burnley
  ['Kyle Walker', 89800, 2027], ['Hannibal Mejbri', 35900, 2028], ['Josh Cullen', 65900, 2027], ['Jamie Vardy', 18000, 2027],
  ['Andréas Hountondji', 18000, 2028], ['Reo Hatate', 59900, 2029], ['Armando Broja', 53900, 2030], ['Bashir Humphreys', 47900, 2030],
  // eng-charlton
  ['Miles Leaburn', 6900, 2028], ['Arthur Okonkwo', 11500, 2027],
  // eng-chelsea
  ['Emiliano Martínez', 209600, 2028], ['Morgan Rogers', 209600, 2033], ['Danny Welbeck', 71800, 2028], ['Reece James', 239500, 2032],
  ['Malo Gusto', 59900, 2030], ['Levi Colwill', 119800, 2029], ['Wesley Fofana', 239500, 2029], ['Moisés Caicedo', 239500, 2033],
  ['Roméo Lavia', 89800, 2030], ['Cole Palmer', 155700, 2033], ['Pedro Neto', 239500, 2032], ['João Pedro', 239500, 2032],
  ['Jamie Gittens', 125700, 2032], ['Maxence Lacroix', 179600, 2032], ['Mike Penders', 29900, 2032], ['Valentín Barco', 71800, 2033],
  ['Geovany Quenda', 41900, 2033], ['Jorrel Hato', 41900, 2031], ['Emmanuel Emegha', 59900, 2033], ['Estêvão Willian', 71800, 2033],
  ['Jordan Henderson', 89800, 2028], ['Marco Palestra', 143700, 2033], ['Pep Chavarría', 89800, 2032],
  // eng-coventry
  ['Bobby Thomas', 8100, 2027], ['Jack Rudoni', 18400, 2028], ['Haji Wright', 29900, 2027], ['Ellis Simms', 29900, 2027], ['Gustavo Hamer', 53900, 2029],
  ['Aurèle Amenda', 53900, 2031], ['Caleb Yirenkyi', 71800, 2031], ['Loum Tchaouna', 71800, 2031], ['Taiwo Awoniyi', 71800, 2028],
  ['Sidiki Cherif', 59900, 2031], ['Stephen Mfuni', 6000, 2027],
  // eng-crystalpalace
  ['Dean Henderson', 119800, 2028], ['Chris Richards', 65900, 2027], ['Adam Wharton', 35900, 2029], ['Ismaïla Sarr', 89800, 2029],
  ['Jørgen Strand Larsen', 119800, 2030], ['Óscar Mingueza', 59900, 2030], ['Yeremy Pino', 107800, 2030], ['Quinten Timber', 71800, 2031],
  ['Evann Guessand', 107800, 2030], ['Anan Khalaili', 71800, 2031], ['Zavier Gozo', 41900, 2031], ['Jaydee Canvot', 24000, 2030],
  // eng-derby
  ['Sammie Szmodics', 32300, 2028],
  // eng-everton
  ['Jordan Pickford', 179600, 2029], ['James Tarkowski', 143700, 2028], ['Jarrad Branthwaite', 143700, 2030], ['Jake O\'Brien', 47900, 2028],
  ['Vitaliy Mykolenko', null, 2029], ['James Garner', 89800, 2030], ['Kiernan Dewsbury-Hall', 95800, 2030], ['Jack Grealish', 269400, 2027],
  ['Thierno Barry', 59900, 2029], ['Brennan Johnson', 89800, 2030], ['Hayden Hackney', 71800, 2031], ['Ainsley Maitland-Niles', 71800, 2029],
  ['Christian Nørgaard', 95800, 2028], ['Merlin Röhl', 59900, 2030], ['Tyler Dibling', 59900, 2029], ['Tyrique George', 29900, 2030],
  ['Harrison Armstrong', 4300, 2028],
  // eng-forest
  ['Liam Delap', 119800, 2031], ['Daniel Muñoz', 83800, 2029], ['Matz Sels', 59900, 2027], ['Murillo', 89800, 2029], ['Nikola Milenković', 125700, 2029],
  ['Ola Aina', 59900, 2028], ['Neco Williams', 95800, 2030], ['Ibrahim Sangaré', 89800, 2028], ['Morgan Gibbs-White', 119800, 2028],
  ['Callum Hudson-Odoi', 107800, 2028], ['Dan Ndoye', 101800, 2030], ['Chris Wood', 119800, 2027], ['Xaver Schlager', 71800, 2028],
  ['Arnaud Kalimuendo', 59900, 2030], ['Ousmane Diomande', 77800, 2030], ['Igor Jesus', 47900, 2029], ['James McAtee', 47900, 2030],
  ['Nicolò Savona', 71800, 2030], ['Jair Cunha', 59900, 2030],
  // eng-fulham
  ['Bernd Leno', 143700, 2027], ['Joachim Andersen', 107800, 2029], ['Calvin Bassey', 53900, 2027], ['Antonee Robinson', 59900, 2028],
  ['Kenny Tete', 77800, 2028], ['Sander Berge', 65900, 2029], ['Emile Smith Rowe', 71800, 2029], ['Alex Iwobi', 95800, 2028],
  ['Rodrigo Muniz', 83800, 2030], ['Gonzalo García', 95800, 2031], ['Hugo Larsson', 71800, null], ['Oscar Bobb', 83800, 2031],
  ['Shea Charles', 65900, 2031], ['Josh King', 12000, 2029],
  // eng-hull
  ['Ilyas Ansah', 41900, 2031], ['Jack Butland', 35900, 2028], ['Brooke Norton-Cuffy', 53900, 2031], ['Konstantinos Tzolakis', 71800, 2031],
  ['Lucas Herrington', 18000, 2031],
  // eng-ipswich
  ['Saša Lukić', 71800, 2030], ['Leif Davis', 35900, 2029], ['Jack Clarke', 29900, 2029], ['Abdul Fatawu', 53900, 2031],
  ['Darnell Furlong', 24000, 2028], ['Exequiel Palacios', 119800, 2030], ['Kjell Scherpen', 53900, 2030], ['Daizen Maeda', 59900, 2029],
  ['Kasey McAteer', 35900, 2029], ['Marcelino Núñez', 41900, 2029], ['Sindre Walle Egeli', 29900, 2030],
  // eng-leeds
  ['Joe Rodon', 59900, 2030], ['Jaka Bijol', 59900, 2030], ['Jayden Bogle', 59900, 2030], ['Ethan Ampadu', 47900, 2027], ['Ao Tanaka', 29900, 2028],
  ['Anton Stach', 65900, 2030], ['Daniel James', 89800, 2029], ['Lukas Nmecha', 71800, 2027], ['James Trafford', 155700, 2031],
  ['Tarik Muharemović', 119800, 2031], ['Nico Elvedi', 71800, 2029], ['Melvin Bard', 53900, null], ['Gabriel Gudmundsson', 71800, 2029],
  ['James Justin', 47900, 2029], ['Noah Okafor', 83800, 2029], ['Sean Longstaff', 95800, 2029], ['Jean-Mattéo Bahoya', 29900, 2027],
  // eng-leicester
  ['Jakub Stolarczyk', 15000, 2027], ['Jannik Vestergaard', 47900, 2027],
  // eng-liverpool
  ['Giorgi Mamardashvili', 77800, 2031], ['Virgil van Dijk', 419100, 2027], ['Jeremie Frimpong', 119800, 2030], ['Conor Bradley', 89800, 2029],
  ['Milos Kerkez', 89800, 2030], ['Ryan Gravenberch', 335300, 2032], ['Alexis Mac Allister', 179600, 2028], ['Dominik Szoboszlai', 299400, 2031],
  ['Wataru Endo', 59900, 2027], ['Florian Wirtz', 239500, 2031], ['Cody Gakpo', 239500, 2030], ['Hugo Ekitiké', 239500, 2031],
  ['Federico Chiesa', 179600, 2028], ['Alexander Isak', 299400, 2031], ['Ronald Araújo', 245500, 2031], ['Bradley Barcola', 299400, 2031],
  ['Jérémy Jacquet', 143700, 2031], ['Giovanni Leoni', 59900, 2031], ['Kostas Tsimikas', null, 2027], ['Víctor Muñoz', 89800, 2032],
  // eng-mancity
  ['Antoine Semenyo', 179600, 2031], ['Enzo Fernández', 419100, 2031], ['Marc Guéhi', 359200, 2031], ['Iliman Ndiaye', 119800, 2031],
  ['Rúben Dias', 299400, 2029], ['Joško Gvardiol', 299400, 2031], ['Abdukodir Khusanov', 89800, 2031], ['Rayan Aït-Nouri', 95800, 2030],
  ['Rico Lewis', 29900, 2028], ['Mateo Kovačić', 167600, 2027], ['Phil Foden', 335300, 2030], ['Rayan Cherki', 209600, 2030],
  ['Jérémy Doku', 179600, 2031], ['Erling Haaland', 628700, 2034], ['Elliot Anderson', 299400, 2031], ['Ayyoub Bouaddi', 41900, 2031],
  ['Gerónimo Rulli', 47900, 2028], ['Gianluigi Donnarumma', 299400, 2030], ['Nico O\'Reilly', 35900, 2030],
  // eng-manutd
  ['Youri Tielemans', 239500, 2031], ['Carlos Baleba', 107800, 2031], ['Matthijs de Ligt', 233500, 2029], ['Lisandro Martínez', 143700, 2027],
  ['Leny Yoro', 143700, 2029], ['Harry Maguire', 179600, 2027], ['Diogo Dalot', 101800, 2028], ['Noussair Mazraoui', 161700, 2028],
  ['Luke Shaw', 179600, 2027], ['Patrick Dorgu', 47900, 2030], ['Manuel Ugarte', 143700, 2029], ['Kobbie Mainoo', 179600, 2031],
  ['Bruno Fernandes', 359200, 2027], ['Matheus Cunha', 179600, 2030], ['Mason Mount', 239500, 2028], ['Bryan Mbeumo', 179600, 2030],
  ['Amad Diallo', 143700, 2030], ['Benjamin Šeško', 191600, 2030], ['Joshua Zirkzee', 125700, 2029], ['Marcus Rashford', 389200, 2028],
  ['Andrey Santos', 89800, 2031], ['Senne Lammens', 71800, 2030],
  // eng-middlesbrough
  ['Riley McGree', 18000, 2028], ['Tommy Conway', 12000, 2028], ['Connor Barron', 6000, 2028], ['Will Lankshear', 29900, 2031],
  // eng-newcastle
  ['Tino Livramento', 59900, 2028], ['Sven Botman', 167600, 2030], ['Fabian Schär', null, 2027], ['Dan Burn', 89800, 2027], ['Joelinton', 179600, 2028],
  ['Harvey Barnes', 95800, 2028], ['Jacob Murphy', 41900, 2027], ['Anthony Elanga', 95800, 2030], ['Bazoumana Touré', 53900, 2031],
  ['Amar Dedić', 107800, 2031], ['Lukáš Horníček', 107800, 2031], ['Aladji Bamba', 71800, 2031], ['Ewen Jaouen', 35900, 2030],
  ['Jacob Ramsey', 143700, 2030], ['Malick Thiaw', 79600, 2029], ['Matias Fernandez-Pardo', 89800, 2031], ['Sean Steur', 53900, 2031],
  ['Yoane Wissa', 167600, 2029],
  // eng-portsmouth
  ['Colby Bishop', 11500, 2028],
  // eng-southampton
  ['James Ward-Prowse', 119800, 2028], ['Flynn Downes', 35900, 2028], ['Caspar Jander', 24000, 2028], ['Finn Azaz', 59900, 2029],
  ['Lewis Dobbin', 47900, 2030],
  // eng-stoke
  ['Ethan Galbraith', 24000, 2030],
  // eng-sunderland
  ['Robin Roefs', 47900, 2031], ['Reinildo Mandava', 41900, 2027], ['Dan Ballard', 53900, 2029], ['Granit Xhaka', 131700, 2027],
  ['Noah Sadiki', 53900, 2030], ['Enzo Le Fée', 89800, 2029], ['Chris Rigg', 35900, 2030], ['Chemsdine Talbi', 59900, 2030],
  ['Wilson Isidor', 47900, 2030], ['Kevin Danso', 71800, null], ['Thomas Meunier', 77800, 2028], ['Malick Fofana', 59900, 2031],
  ['Brian Brobbey', 89800, 2029], ['Habib Diarra', 84400, 2030], ['Jules Ahoka', 47900, 2031], ['Nilson Angulo', 59900, 2030],
  ['Nordi Mukiele', 107800, 2029],
  // eng-swansea
  ['Ross Stewart', 24000, 2029],
  // eng-tottenham
  ['Marcos Senesi', 179600, 2030], ['Jan Paul van Hecke', 119800, 2031], ['Martin Dúbravka', 35900, 2027], ['Omar Marmoush', 329300, null],
  ['Sandro Tonali', 329300, 2032], ['Micky van de Ven', 287400, 2031], ['Pedro Porro', 101800, 2028], ['Destiny Udogie', 89800, 2030],
  ['Lucas Bergvall', 107800, 2031], ['Archie Gray', 59900, 2030], ['James Maddison', 203600, 2028], ['Dejan Kulusevski', 131700, 2028],
  ['Mohammed Kudus', 179600, 2031], ['Dominic Solanke', 119800, 2030], ['Richarlison', 107800, 2027], ['Conor Gallagher', 179600, 2031],
  ['Mykhailo Mudryk', 116200, null], ['Alfie Dorrington', null, 2029], ['Andy Robertson', 191600, 2030], ['Mateus Fernandes', 239500, 2031],
  ['Mathys Tel', 59900, 2031], ['Tosin Adarabioyo', 143700, 2030], ['Xavi Simons', 239500, 2030],
  // eng-watford
  ['Stephy Mavididi', 11500, 2028], ['Jordan Zemura', 9800, 2027],
  // eng-westham
  ['Joël Piroe', 47900, 2027], ['Alphonse Areola', 143700, 2027], ['Mads Hermansen', 53900, 2030], ['Max Kilman', 119800, 2031],
  ['Konstantinos Mavropanos', 59900, 2028], ['Tomáš Souček', 107800, 2027], ['Jarrod Bowen', 179600, 2030], ['Taty Castellanos', 92200, 2030],
  ['Soungoutou Magassa', 41900, 2031],
  // eng-wolves
  ['Raúl Jiménez', 119800, 2028], ['Kieran Trippier', 119800, 2028], ['José Sá', 89800, 2028], ['Toti Gomes', 95800, 2029],
  ['Jean-Ricner Bellegarde', 89800, 2028], ['Marshall Munetsi', 83800, 2028], ['Adam Armstrong', 77800, 2029],
  // eng-wrexham
  ['Ollie Rathbone', 18000, 2028], ['Josh Windass', 18000, 2028], ['Kieffer Moore', 35900, 2028], ['Nathan Broadhead', 15000, 2029],
  // esp-alaves
  ['Antonio Sivera', 35000, 2030], ['Jonny Otto', 12500, 2027], ['Antonio Blanco', 20000, 2027], ['Toni Martínez', 34300, 2028],
  ['Grégoire Swiderski', null, 2027],
  // esp-athletic
  ['Unai Simón', 96200, 2029], ['Dani Vivian', 70000, 2032], ['Aitor Paredes', 40000, 2029], ['Yuri Berchiche', 60000, 2027],
  ['Mikel Jauregizar', 40000, 2031], ['Oihan Sancet', 80000, 2032], ['Nico Williams', 253000, 2035], ['Iñaki Williams', 219300, 2028],
  ['Gorka Guruzeta', 46200, 2028], ['Álex Berenguer', 57700, 2027], ['Jesús Areso', 86500, 2031], ['Alex Padilla', 14400, 2029],
  ['Beñat Gerenabarrena', null, 2027], ['Robert Navarro', 23000, 2030], ['Christian Imga', null, 2031],
  // esp-atletico
  ['Cristian Romero', 185000, 2031], ['Jan Oblak', 375000, 2028], ['Robin Le Normand', 120000, 2029], ['David Hancko', 123000, 2030],
  ['Marcos Llorente', 160000, 2027], ['Koke', 115000, 2027], ['Pablo Barrios', 107500, 2030], ['Johnny Cardoso', 80200, 2030],
  ['Álex Baena', 160000, 2030], ['Giuliano Simeone', 15000, 2028], ['Julián Álvarez', 240000, 2030], ['Alexander Sørloth', 138500, 2028],
  ['Ademola Lookman', 240000, 2030], ['Jonathan David', 215000, null], ['Alejandro Grimaldo', 160000, 2030], ['Lee Kang-in', 115000, 2031],
  ['Morten Hjulmand', 115000, 2031], ['Rodrigo Mendoza', 53800, 2031], ['Jorge Domínguez', 800, 2028], ['Salvi Esquivel', null, 2027],
  // esp-barcelona
  ['Rodri', 385000, 2030], ['Anthony Gordon', 211500, 2031], ['Joan García', 115400, 2031], ['Wojciech Szczęsny', 57700, 2027],
  ['Pau Cubarsí', 77000, 2029], ['Eric García', null, 2031], ['Andreas Christensen', 173000, 2028], ['Jules Koundé', 300000, 2030],
  ['Alejandro Balde', 35000, 2028], ['Frenkie de Jong', 365000, 2029], ['Pedri', 240000, 2030], ['Gavi', 175000, 2030], ['Dani Olmo', 240000, 2031],
  ['Fermín López', 175000, 2031], ['Lamine Yamal', 320000, 2031], ['Raphinha', 320000, 2028], ['Karim Adeyemi', 225000, 2031],
  ['Dominik Livaković', 77000, 2030], ['João Cancelo', 220000, 2028], ['Gabriel Jesus', 250000, 2028], ['Marc Bernal', 10000, 2027],
  // esp-betis
  ['Diego Llorente', 57700, 2028], ['Marc Bartra', 50000, 2027], ['Natan', 57700, 2030], ['Pablo Fornals', 57700, 2029], ['Isco', 115400, 2027],
  ['Giovani Lo Celso', 77000, 2028], ['Abde Ezzalzouli', 38500, 2029], ['Antony', 86500, 2029], ['Cucho Hernández', 77000, 2030],
  ['Dani Ceballos', null, 2029], ['Troy Parrott', 61500, 2031], ['Álvaro Fidalgo', 38500, 2030],
  // esp-celta
  ['Iván Villar', 20000, 2027], ['Carl Starfelt', 30500, 2027], ['Ilaix Moriba', 27000, 2029], ['Borja Iglesias', 46000, 2027],
  ['Williot Swedberg', 25000, 2029], ['Jones El-Abdellaoui', 9600, 2029],
  // esp-deportivo
  ['José María Giménez', 120000, 2028], ['Marc Casadó', 10000, 2028], ['Yeremay Hernández', 12100, 2030], ['Angeliño', 54000, null],
  ['Pierre-Emerick Aubameyang', 57700, 2028], ['Jonathan Asp Jensen', 3500, 2031], ['David Mella', 1500, 2029], ['Lucas Noubi', 6000, 2029],
  // esp-elche
  ['Matías Dituro', 12500, 2027], ['Pedro Bigas', 20000, 2027], ['Marc Aguado', 9600, 2027], ['Javier Morcillo', 7500, 2030],
  ['Buba Sangaré', 12500, 2031], ['Facundo Buonanotte', 28800, 2027], ['Ali Houary', null, 2028],
  // esp-espanyol
  ['Marko Dmitrović', 23000, 2028], ['Pol Lozano', 20000, 2027], ['Javi Puado', 38500, 2030], ['Roberto Fernández', 38500, 2031],
  // esp-getafe
  ['David Soria', null, 2030], ['Djené', 35000, 2027], ['Borja Mayoral', 77000, 2027], ['Dani Carvajal', null, 2027], ['Mario Martín', 28000, 2030],
  ['Davinchi', 2900, 2028], ['Jean Ives Valou', null, 2027],
  // esp-girona
  ['Fran Beltrán', 25000, 2030], ['Paulo Gazzaniga', 27000, 2027], ['Bryan Gil', 57700, 2030],
  // esp-levante
  ['Mathew Ryan', 23000, 2027], ['Iván Romero', 22000, 2028], ['Aïssa Mandi', 17300, 2028], ['Dani Requena', null, 2027], ['Nacho Pérez', null, 2028],
  ['Ifeanyi Ndukwe', 5800, 2027], ['Paco Cortés', 3800, 2028],
  // esp-mallorca
  ['Martin Valjent', 57500, 2029], ['Sergi Darder', 126000, 2028],
  // esp-osasuna
  ['Sergio Herrera', 38500, 2028], ['Alejandro Catena', 28800, 2028], ['Lucas Torró', 38500, 2027], ['Aimar Oroz', 28800, 2029],
  ['Rubén García', 27000, 2028], ['Ante Budimir', 48000, 2027], ['Romain Del Castillo', 30000, 2028], ['Iñigo Arguibide', 5000, 2027],
  // esp-oviedo
  ['Aarón Escandell', 16400, 2027],
  // esp-racing
  ['Iván Martín', 50000, 2030], ['Sergio Canales', 24000, 2028], ['Julen Agirrezabala', 30000, 2031], ['Yassir Zabiri', 15700, 2027],
  ['Jorge Salinas', 4000, 2029], ['Iker Luque', 15000, 2028],
  // esp-rayo
  ['Augusto Batalla', 30000, 2030], ['Florian Lejeune', 34600, 2027], ['Andrei Rațiu', 20000, 2028], ['Pathé Ciss', 20000, 2027],
  ['Unai López', 25000, 2029], ['Isi Palazón', 30000, 2028], ['Jorge de Frutos', 27000, 2028], ['Álvaro García', 40000, 2028],
  ['Rayane Belaid', null, 2031], ['Marco de las Sias', null, 2027],
  // esp-realmadrid
  ['Marc Cucurella', 240000, 2032], ['Ibrahima Konaté', 384000, 2030], ['Bernardo Silva', 400000, 2028], ['Thibaut Courtois', 290000, 2027],
  ['Andriy Lunin', 67000, 2030], ['Antonio Rüdiger', 280000, 2027], ['Éder Militão', 280000, 2028], ['Dean Huijsen', 173000, 2030],
  ['Raúl Asencio', 120000, 2031], ['Trent Alexander-Arnold', 320000, 2031], ['Álvaro Carreras', 145000, 2030], ['Ferland Mendy', 200000, 2028],
  ['Aurélien Tchouaméni', 200000, 2028], ['Federico Valverde', 320000, 2029], ['Eduardo Camavinga', 240000, 2029], ['Jude Bellingham', 400000, 2029],
  ['Arda Güler', 173000, 2032], ['Rodrygo', null, 2028], ['Brahim Díaz', 140000, 2027], ['Vinícius Júnior', 600000, 2032],
  ['Kylian Mbappé', 600000, 2029], ['Endrick', 80000, 2030], ['Denzel Dumfries', 200000, 2030], ['Yan Diomande', 173000, 2033],
  ['Carlos Espí', 61500, 2031],
  // esp-realsociedad
  ['Yangel Herrera', 77000, 2030], ['Álex Remiro', 77000, 2027], ['Igor Zubeldia', 58000, 2029], ['Jon Aramburu', 38500, 2030],
  ['Sergio Gómez', 48000, 2030], ['Takefusa Kubo', 77000, 2029], ['Ander Barrenetxea', 65000, 2030], ['Mikel Oyarzabal', 115400, 2028],
  ['Orri Óskarsson', 23000, 2030], ['Mamadou Sarr', 41900, 2033], ['Jon Martín', 23000, 2032], ['Héctor Fort', 25000, 2031],
  // esp-sevilla
  ['José Ángel Carmona', 44000, 2028], ['Lucien Agoumé', 50000, 2028], ['Rubén Vargas', 57500, 2029], ['Isaac Romero', 63500, 2028],
  ['Youssouf Fofana', null, 2028], ['Lucas Stassin', 45000, 2029], ['Julio Díaz', 15000, 2031], ['Fran González', 23000, 2031],
  // esp-valencia
  ['Arnau Martínez', 48500, 2031], ['Stole Dimitrievski', null, 2028], ['César Tárrega', 48000, 2030], ['Mouctar Diakhaby', 67300, 2027],
  ['José Gayà', 96200, 2027], ['Javi Guerra', 48000, 2029], ['Pepelu', 28800, 2028], ['Diego López', 28800, 2029], ['Hugo Duro', 77000, 2028],
  ['Ryunosuke Sato', 23000, 2031],
  // esp-villarreal
  ['Carlos Romero', null, 2027], ['Luiz Júnior', 38500, 2030], ['Juan Foyth', 77000, 2029], ['Logan Costa', 48000, 2031], ['Renato Veiga', 57700, 2031],
  ['Sergi Cardona', 28800, 2027], ['Santi Comesaña', 48000, 2028], ['Pape Gueye', 67700, 2028], ['Nicolas Pépé', 67300, 2028],
  ['Ayoze Pérez', 77000, 2028], ['Gerard Moreno', 67300, 2027], ['Georges Mikautadze', 86500, 2030], ['Péter Gulácsi', 67300, 2028],
  ['Nathan Saliba', 35000, 2031], ['Santiago Mouriño', 28800, 2030], ['Tani Oluwaseyi', 48000, 2030], ['Thiago Fernández', null, 2031],
  ['Alex Freeman', null, 2032], ['Carlos Macià', null, 2031], ['Pau Navarro', 30000, 2031], ['Alassane Diatta', null, 2030],
  // eur-paok
  ['Kristijan Jakić', 44000, 2028],
  // eur-slavia
  ['David Jurásek', null, 2029],
  // fra-angers
  ['Jordan Lefort', 41900, 2029], ['Anthony Lopes', 34600, 2028], ['Amine El Ouazzani', 12500, null], ['Prosper Peter', 4200, 2028],
  ['Harouna Djibirin', 5200, 2028], ['Anthony Bermont', 9200, 2027], ['Bané Diatta', null, 2030], ['Emmanuel Biumla', 15800, 2028],
  // fra-auxerre
  ['Arthur Piedfort', null, 2030], ['Rayan Mandengue', null, 2028], ['Lamfia Dioubaté', null, 2029], ['Elikya Legros', 6900, 2030],
  ['Telli Siwe', 4200, 2029],
  // fra-brest
  ['Brendan Chardonnet', 25000, 2027], ['Kenny Lala', 27000, 2027], ['Hugo Magnetti', 21000, 2027], ['Ludovic Ajorque', 49000, 2027],
  ['Gautier Lloris', 34600, 2028], ['Joseph Nonge', null, 2029], ['Noah Edjouma', null, 2027], ['Raphaël Le Guen', 3100, 2029],
  // fra-lemans
  ['Habib Diallo', 46000, 2029], ['Noa Boissé', 1100, 2029], ['Daouda Traoré', null, 2027],
  // fra-lens
  ['Jean-Clair Todibo', 67300, null], ['Robin Risser', 23000, 2030], ['Jonathan Gradit', 48000, 2028], ['Ruben Aguilar', 32000, 2028],
  ['Florian Thauvin', 46200, 2028], ['Odsonne Édouard', 77000, 2028], ['Franjo Ivanović', 23000, null], ['Andrija Bulatovic', 6900, 2030],
  // fra-lille
  ['Berke Özer', 34600, 2029], ['Nathan Ngoy', 22500, 2029], ['Romain Perraud', 38700, 2028], ['Benjamin André', 55000, 2028],
  ['Hákon Arnar Haraldsson', 21000, 2028], ['Osame Sahraoui', 23000, 2029], ['Hamza Igamane', 31000, 2030], ['Ethan Mbappé', 14500, 2027],
  ['Maxima Goffi', null, 2028], ['Isaac Cossier', null, 2030],
  // fra-lorient
  ['Yvon Mvogo', 27000, 2027], ['Tosin Aiyegun', 23000, 2027], ['Arthur Avom', null, 2027], ['Gabin Bernardeau', 12700, 2030],
  ['Noah Mbamba', 7200, 2027],
  // fra-lyon
  ['Dominik Greif', 23000, 2029], ['Moussa Niakhaté', 69200, 2028], ['Clinton Mata', 34600, 2028], ['Nicolás Tagliafico', null, 2027],
  ['Corentin Tolisso', 105000, 2027], ['Tanner Tessmann', 41500, 2029], ['Pavel Šulc', 28800, 2030], ['Ernest Nuamah', 53000, 2028],
  ['Tyler Morton', 28800, 2030], ['Zachary Athekame', 21200, 2027], ['Kail Boudache', null, 2031], ['Noah Nartey', null, 2030],
  ['Khalis Merah', 16400, 2029], ['Julien Duranville', 34600, 2031],
  // fra-marseille
  ['Nayef Aguerd', 92000, 2030], ['CJ Egan-Riley', 44200, 2028], ['Pierre-Emile Højbjerg', 115000, 2028], ['Geoffrey Kondogbia', 105000, 2027],
  ['Amine Gouiri', 86500, 2029], ['Igor Paixão', 81000, 2030], ['Emerson Palmieri', 57700, 2027], ['Keyliane Abdallah', null, 2028],
  ['Timothy Weah', 85500, 2030], ['Ulisses Garcia', 27000, 2028], ['Nouhoum Kamissoko', null, 2027],
  // fra-metz
  ['Jonathan Fischer', 15800, 2029],
  // fra-monaco
  ['Philipp Köhn', 23000, 2028], ['Mohammed Salisu', 57700, 2028], ['Eric Dier', 77000, 2028], ['Vanderson', 57700, 2028],
  ['Denis Zakaria', 77000, 2028], ['Lamine Camara', 18500, 2030], ['Aleksandr Golovin', 75000, 2029], ['Takumi Minamino', 86500, 2027],
  ['Ansu Fati', 71200, 2030], ['Folarin Balogun', 55200, 2028], ['Matthis Abline', 69200, 2031], ['Lucas Michal', 7700, 2029],
  ['Lukas Hradecky', 50000, 2027], ['Paris Brunner', 9600, 2028], ['Sadibou Sané', 34500, 2031],
  // fra-nice
  ['Mohamed Amoura', 72000, null], ['Laurent Abergel', 38800, 2029], ['Gauthier Hein', 34600, 2029], ['Yehvann Diouf', 21000, 2030],
  ['Hicham Boudaoui', 38500, 2027], ['Morgan Sanson', 50000, 2027], ['Sofiane Diop', 81000, 2027], ['Djibril Coulibaly', 2900, 2028],
  // fra-parisfc
  ['Diego Coppola', 55000, 2031], ['Kevin Trapp', 48500, 2028], ['Lassine Sinayoko', 34600, 2029], ['Pablo Pagis', 28800, 2031],
  ['Obed Nkambadio', 9600, 2027], ['Ilan Kebbal', 12500, 2028], ['Emmanuel Mbemba', null, 2030],
  // fra-psg
  ['Lucas Digne', 127000, 2029], ['Ferran Torres', 254000, 2031], ['Maghnes Akliouche', 127000, 2031], ['Lucas Chevalier', 115000, 2030],
  ['Marquinhos', 258000, 2028], ['Willian Pacho', 254000, 2031], ['Lucas Beraldo', 127000, 2031], ['Illia Zabarnyi', 105000, 2030],
  ['Achraf Hakimi', 258000, 2030], ['Nuno Mendes', 185000, 2029], ['Lucas Hernández', 254000, 2028], ['João Neves', 254000, 2031],
  ['Fabián Ruiz', 254000, 2028], ['Warren Zaïre-Emery', 220000, 2029], ['Senny Mayulu', 69200, 2031], ['Désiré Doué', 115000, 2029],
  ['Khvicha Kvaratskhelia', 208000, 2029], ['Ousmane Dembélé', 346000, 2028], ['Mika Godts', 127000, 2031], ['Naoufel El Hannach', null, 2027],
  // fra-rennes
  ['Arnaud Nordin', 34500, 2029], ['Esteban Lepaul', 42000, 2029], ['Issa Soumaré', 23000, 2030], ['Adrien Thomasson', 17300, 2029],
  ['Brice Samba', 92000, 2029], ['Valentin Rongier', 92000, 2028], ['Ludovic Blas', 53000, 2027], ['Charlie Cresswell', 20000, null],
  ['Eliezer Mayenda', 38500, 2031], ['Mahamadou Nagida', 7700, 2029], ['Abdelhamid Aït Boudlal', 2900, 2028],
  // fra-strasbourg
  ['Filip Jørgensen', 57700, null], ['Conrad Harder', 72000, null], ['Sebastian Nanasi', 21000, 2029], ['Dário Essugo', 36400, null],
  ['Diogo Sousa', 23100, 2031], ['Samir El Mourabet', 9600, 2027], ['Samuel Amo-Ameyaw', 9600, 2029], ['Karim Coulibaly', 12600, 2031],
  ['Genesis Antwi', null, 2027],
  // fra-toulouse
  ['Guillaume Restes', 19200, 2028], ['Rasmus Nicolaisen', 41900, 2027], ['Cristian Cásseres', 23000, 2028], ['Aron Dønnum', 31500, 2027],
  ['Mathis Amougou', 21000, null], ['Thomas Jørgensen', null, 2030], ['Santiago Hidalgo', 12300, 2029], ['Alexis Vossah', 12700, 2030],
  ['Sion Oppong', null, 2030], ['Seny Koumbassa', 6900, 2030],
  // ger-augsburg
  ['Finn Dahmen', 38500, 2027], ['Jeffrey Gouweleeuw', 43500, 2027], ['Alexis Claude-Maurice', 34600, 2027], ['Yannik Keitel', 19200, 2028],
  ['Hennes Behrens', 36000, 2031], ['Mert Kömür', 19200, 2029], ['Rodrigo Ribeiro', 23000, 2031], ['Arijon Ibrahimovic', 30700, 2027],
  ['Uchenna Ogundu', 9000, 2031], ['Noahkai Banks', 12500, 2029],
  // ger-bayern
  ['Manuel Neuer', 288000, 2027], ['Jonas Urbig', 34500, 2029], ['Dayot Upamecano', 307700, 2030], ['Jonathan Tah', 230800, 2029],
  ['Kim Min-jae', 230000, 2028], ['Hiroki Ito', 72700, 2028], ['Alphonso Davies', 288000, 2030], ['Josip Stanišić', 127000, 2029],
  ['Konrad Laimer', 173100, 2027], ['Joshua Kimmich', 385000, 2029], ['Aleksandar Pavlović', 34600, 2029], ['Jamal Musiala', 480000, 2030],
  ['Michael Olise', 259000, 2029], ['Luis Díaz', 270000, 2029], ['Lennart Karl', 10500, 2028], ['Harry Kane', 480000, 2027],
  ['Nathaniel Brown', 100000, 2031], ['Tom Bischof', 29000, 2029], ['Bara Sapoko Ndiaye', 5000, 2031],
  // ger-dortmund
  ['Ethan Nwaneri', 46500, null], ['Gregor Kobel', 192300, 2028], ['Nico Schlotterbeck', 192300, 2031], ['Waldemar Anton', 115300, 2028],
  ['Ramy Bensebaini', 86500, 2027], ['Julian Ryerson', 96200, 2028], ['Emre Can', 100000, 2027], ['Felix Nmecha', 115300, 2028],
  ['Jobe Bellingham', 49500, 2030], ['Marcel Sabitzer', 144200, 2027], ['Maximilian Beier', 96200, 2029], ['Serhou Guirassy', 173000, 2028],
  ['Joey Veerman', 67300, 2031], ['Konstantinos Karetsas', 67300, 2031],
  // ger-frankfurt
  ['Kauã Santos', 23000, 2030], ['Robin Koch', 96200, 2030], ['Mario Götze', 71200, 2027], ['Can Uzun', 25000, 2029], ['Ansgar Knauff', 28800, 2028],
  ['Jonathan Burkardt', 96200, 2030], ['Noah Atubolu', 57700, null], ['Ritsu Dōan', 77000, 2030], ['Raphael Onyedika', 35700, 2031],
  ['Elias Baum', 11500, 2028], ['Noël Aséko', 24000, 2031], ['Oscar Højlund', 9200, 2029],
  // ger-freiburg
  ['Matthias Ginter', 119200, 2027], ['Patrick Osterhage', 28800, 2028], ['Mio Backhaus', 15000, 2030],
  // ger-gladbach
  ['Moritz Nicolas', 34600, 2029], ['Ko Itakura', 77000, 2030], ['Joe Scally', 28800, 2027], ['Franck Honorat', 89400, 2029],
  ['Kevin Stöger', 48000, 2027], ['Tim Kleindienst', null, 2028], ['Fabio Chiarodia', 12700, 2027], ['Jan Leszczynski', null, 2030],
  // ger-hamburg
  ['Miro Muheim', 36300, 2027], ['Fábio Vieira', null, 2030], ['Terem Moffi', 53800, 2029], ['David Møller Wolfe', 35000, 2027],
  ['Alexander Røssing-Lelesiit', 9000, 2030], ['Kofi Amoako', null, 2030], ['Shafiq Nandja', null, 2030],
  // ger-heidenheim
  ['Patrick Mainka', 38500, 2029], ['Jan Schöppner', 29000, 2028],
  // ger-hoffenheim
  ['Oliver Baumann', 68800, 2028], ['Ozan Kabak', 54400, 2030], ['Vladimír Coufal', 72500, 2028], ['Andrej Kramarić', 77000, 2028],
  ['Patrick Wimmer', 77000, 2031], ['Adam Daghim', 55700, 2031], ['Mats Rots', 23000, 2031], ['Max Moerstedt', 9000, 2030],
  // ger-koln
  ['Thijs Dallinga', 57700, null], ['Ellyes Skhiri', 53800, 2028], ['Marvin Schwäbe', 43500, 2027], ['Said El Mala', 53800, 2031],
  ['Ragnar Ache', 55000, 2029], ['Rav van den Berg', 21700, 2030], ['Jahmai Simpson-Pusey', null, 2030], ['Mikey Moore', 5800, 2027],
  ['Paul Okon-Engstler', null, 2030],
  // ger-leipzig
  ['Maxime Estève', 60000, 2031], ['Ørjan Nyland', 25000, 2028], ['Christopher Nkunku', 177000, null], ['Rocco Reitz', 70000, 2031],
  ['Maarten Vandevoordt', 28800, 2029], ['Willi Orbán', 107600, 2027], ['Castello Lukeba', 90300, 2029], ['David Raum', 142700, 2027],
  ['Ridle Baku', 67300, 2027], ['Christoph Baumgartner', 77000, 2028], ['Assan Ouédraogo', 24000, 2029], ['Antonio Nusa', 43200, 2029],
  ['Ezechiel Banzuzi', 28800, 2030],
  // ger-leverkusen
  ['Loïc Badé', 90300, 2030], ['Mark Flekken', 90400, 2028], ['Edmond Tapsoba', 96200, 2028], ['Jarell Quansah', 67300, 2030],
  ['Robert Andrich', 77000, 2028], ['Malik Tillman', 72500, 2030], ['Ibrahim Maza', 48000, 2030], ['Nathan Tella', 34600, 2028],
  ['Christian Kofane', 6700, 2029], ['Patrik Schick', 192300, 2030], ['Afonso Moreira', 67300, 2031], ['Guéla Doué', 72000, 2031],
  ['Moussa Diaby', 115000, 2031], ['Miguel Gutiérrez', 96200, 2031], ['Tim Oermann', null, 2029], ['Victor Boniface', 107700, 2028],
  // ger-mainz
  ['Phillip Tietz', 25400, 2028], ['Ransford Königsdörffer', 28800, 2029], ['Eric Martel', 12500, 2029], ['Robin Zentner', 48500, 2028],
  ['Nadiem Amiri', 55000, 2028], ['Kaishu Sano', 16300, 2028], ['Paul Nebel', 27300, 2027], ['Kacper Potulski', 5400, 2028],
  // ger-paderborn
  ['Marvin Pieringer', 28800, 2030], ['Ruben Müller', 4800, 2027], ['Deniz Zeitler', 5800, 2027], ['Florian Pruhs', 1500, 2027],
  // ger-schalke
  ['Hwang Hee-chan', 80000, null], ['Robin Gosens', 72000, null], ['Kenan Karaman', 21700, 2028], ['Vitalie Becker', 2100, 2027],
  ['Mert Can Ayhan', 3700, 2028], ['Luca Vozar', null, 2028],
  // ger-stuttgart
  ['Grischa Prömel', 28800, 2029], ['Jeff Chabot', 42300, 2028], ['Ameen Al-Dakhil', 28800, 2028], ['Maximilian Mittelstädt', 71200, 2028],
  ['Josha Vagnoman', 42300, 2028], ['Angelo Stiller', 86500, 2028], ['Atakan Karazor', 36500, 2028], ['Chris Führich', 48000, 2028],
  ['Jamie Leweling', 53800, 2029], ['Bilal El Khannouss', 54400, 2030], ['Ermedin Demirović', 71200, 2028], ['Deniz Undav', 86500, 2027],
  ['Leo Sauer', 38500, 2031], ['Dennis Seimen', null, 2029], ['Dženan Pejčinović', 48000, 2031], ['Laurin Ulrich', null, 2028],
  ['Leonidas Stergiou', null, 2028], ['Lorenz Assignon', 36500, 2029], ['Tiago Tomás', 46200, 2029],
  // ger-union
  ['Andrej Ilić', 27000, 2027], ['Felix Uduokhai', 28800, 2028], ['Emmanuel Latte Lath', 53800, null], ['Linus Güther', null, 2028],
  // ger-werder
  ['Marco Friedl', 25000, 2028], ['Niklas Stark', 26500, 2028], ['Mitchell Weiser', 38500, 2027], ['Senne Lynen', 22500, 2027],
  ['Jens Stage', 12500, 2027], ['Youri Regeer', null, 2029], ['Mick Schmetgens', null, 2029],
  // ger-wolfsburg
  ['Joakim Mæhle', 71200, 2027], ['Mattias Svanberg', 53800, 2027], ['Fabian Reese', null, 2030],
  // ita-atalanta
  ['Marco Carnesecchi', 28800, 2028], ['Isak Hien', 43300, 2028], ['Raoul Bellanova', 63500, 2029], ['Charles De Ketelaere', 88500, 2028],
  ['Kamaldeen Sulemana', 57000, 2029], ['Gianluca Scamacca', 112000, 2027], ['Nikola Krstović', 59600, 2030], ['Relja Obric', null, 2028],
  // ita-bologna
  ['Juan Miranda', 53500, 2027], ['Lewis Ferguson', 25000, 2028], ['Riccardo Orsolini', 77000, 2031], ['Artem Dovbyk', 105700, null],
  ['Arthur Theate', 72000, null], ['Federico Bernardeschi', 63500, 2027], ['Samuel Mbangula', 38500, null], ['Torbjørn Heggem', 19600, 2029],
  ['Eivind Helland', 14200, 2030], ['Mikel Amondarain', null, 2031],
  // ita-cagliari
  ['Harry Winks', 53800, 2028], ['Elia Caprile', 27100, 2029], ['Yerry Mina', 37000, 2028], ['M\'Bala Nzola', 24000, 2027],
  ['Juan Rodríguez', 10800, 2030], ['Alessandro Romano', null, 2027], ['Raphael Kofler', null, 2027], ['Joseph Liteta', 5400, 2030],
  ['Yael Trepy', 5400, 2030],
  // ita-como
  ['Robert Sánchez', 87500, null], ['Trevoh Chalobah', 127000, 2031], ['Luis Milla', 35700, 2029], ['Jean Butez', 17000, 2028],
  ['Marc-Oliver Kempf', 49400, 2029], ['Álex Valle', 10800, 2029], ['Maximo Perrone', 36500, 2029], ['Nico Paz', 17900, 2028],
  ['Jesús Rodríguez', 21300, 2030], ['Assane Diao', 19200, 2029], ['Moise Kean', 175000, null], ['Samuele Ricci', 77000, 2029],
  ['Yan Couto', 96200, null],
  // ita-cremonese
  ['Federico Baschirotto', 35600, 2028], ['Federico Bonazzoli', 35600, 2028],
  // ita-fiorentina
  ['Beto', 72000, 2030], ['Franco Mastantuono', 61500, null], ['David de Gea', 105700, 2028], ['Luca Ranieri', 42300, 2028], ['Dodô', 38500, 2027],
  ['Nicolò Fagioli', 63500, 2028], ['Mateo Pellegrino', 53800, 2031], ['Pedro Gonçalves', 75000, null], ['João Mário', 53800, null],
  ['Álex Jiménez', 42300, 2027], ['Viery', 42300, 2031], ['Alieu Njie', 10500, 2027],
  // ita-frosinone
  ['Romano Schmid', 18500, 2030], ['Matteo Cichella', 2500, 2027], ['Seydou Fini', 7100, 2027], ['Wisdom Amey', null, 2027],
  // ita-genoa
  ['Milutin Osmajić', 12500, 2029], ['Djibril Sow', 72000, 2030], ['Johan Vásquez', 24600, 2028], ['Morten Frendrup', 19800, 2028],
  ['Vitinha', 64500, 2028], ['Ethan Meichtry', null, 2030], ['Alexsandro Amorim', 8800, 2030], ['Samuel Wiafe', null, 2030],
  ['David Puczka', null, 2031],
  // ita-inter
  ['Curtis Jones', 123000, 2031], ['John Stones', 142000, 2028], ['Djed Spence', 105700, 2031], ['Josep Martínez', 53500, 2029],
  ['Alessandro Bastoni', 177000, 2028], ['Yann Bisseck', 105700, 2031], ['Federico Dimarco', 142000, 2028], ['Carlos Augusto', 53500, 2028],
  ['Hakan Çalhanoğlu', 215000, 2027], ['Nicolò Barella', 230000, 2029], ['Henrikh Mkhitaryan', 71200, 2027], ['Petar Sučić', 53500, 2030],
  ['Piotr Zieliński', 161500, 2028], ['Lautaro Martínez', 320000, 2029], ['Marcus Thuram', 145000, 2028], ['Ange-Yoan Bonny', 71200, 2030],
  ['Pio Esposito', 88500, 2032], ['Ivan Provedel', 53800, 2029], ['Aleksandar Stankovic', 53500, 2031], ['Matteo Lavelli', null, 2027],
  // ita-juventus
  ['Guglielmo Vicario', 87500, null], ['Pape Matar Sarr', 102000, 2030], ['Jhon Lucumí', 88500, 2030], ['Gleison Bremer', 177000, 2029],
  ['Federico Gatti', 88500, 2030], ['Pierre Kalulu', 85000, 2029], ['Lloyd Kelly', 44000, 2029], ['Andrea Cambiaso', 86500, 2029],
  ['Juan Cabal', 46200, 2029], ['Manuel Locatelli', 142000, 2030], ['Khéphren Thuram', 88500, 2029], ['Teun Koopmeiners', 110000, 2029],
  ['Weston McKennie', 148200, 2030], ['Kenan Yıldız', 215300, 2030], ['Francisco Conceição', 88500, 2030], ['Zeki Çelik', 121000, 2029],
  ['Kamil Grabara', 61500, null], ['Jérémie Boga', 88500, 2029], ['Nick Woltemade', 153800, null], ['Daniele Rugani', 63500, 2028],
  ['Edon Zhegrova', 88500, 2030], ['Jeff Ekhator', 46200, 2031], ['Kerim Alajbegović', 107000, 2031], ['Randal Kolo Muani', 177000, 2031],
  // ita-lazio
  ['Albert Guðmundsson', 77000, null], ['Davide Frattesi', 105700, null], ['Nuno Tavares', 71200, 2029], ['Nicolò Rovella', 71200, 2028],
  ['Mattia Zaccagni', 112000, 2029], ['Gustav Isaksen', 36900, 2028], ['Mattéo Cancellieri', 28500, 2027], ['Andrea Pinamonti', 72000, 2031],
  ['Diogo Leite', 12500, 2029], ['Danilho Doekhi', 24000, 2029], ['Josip Šutalo', 38500, null], ['Edoardo Motta', 5400, 2030],
  // ita-lecce
  ['Wladimiro Falcone', 25000, 2028], ['Kialonda Gaspar', 11300, 2027], ['Lameck Banda', null, 2027], ['Willem Geubbels', 36000, 2030],
  ['Tiago Gabriel', 6300, 2027], ['Olaf Gorter', null, 2029], ['Elijah Scott', null, 2027],
  // ita-milan
  ['Mario Gila', 160000, 2031], ['Mike Maignan', 177000, 2031], ['Fikayo Tomori', 88000, 2028], ['Strahinja Pavlović', 60000, 2028],
  ['Matteo Gabbia', 63000, 2029], ['Koni De Winter', 71200, 2030], ['Pervis Estupiñán', 72000, 2030], ['Luka Modrić', 125000, 2027],
  ['Ruben Loftus-Cheek', 105000, 2027], ['Ardon Jashari', 86500, 2030], ['Christian Pulisic', 100000, 2027], ['Gonçalo Ramos', 177000, 2031],
  ['Diego Moreira', 105700, 2031], ['Adrien Rabiot', 177000, 2028], ['Alphadjo Cisse', 35700, 2030], ['Francesco Camarda', 35800, 2031],
  ['Samuel Chukwueze', null, 2028], ['Warren Bondo', null, 2029], ['Omari Hutchinson', 105700, null],
  // ita-napoli
  ['Sam Beukema', 88900, 2030], ['Giovane', 42300, 2030], ['Alex Meret', 88500, 2027], ['Vanja Milinković-Savić', 60500, 2030],
  ['Alessandro Buongiorno', 88500, 2029], ['Amir Rrahmani', 61700, 2027], ['Giovanni Di Lorenzo', 105800, 2030], ['Leonardo Spinazzola', 64000, 2028],
  ['Mathías Olivera', 71000, 2030], ['Stanislav Lobotka', 70000, 2027], ['Frank Anguissa', 67500, 2027], ['Scott McTominay', 105700, 2028],
  ['Kevin De Bruyne', 213000, 2027], ['Matteo Politano', 105700, 2028], ['David Neres', 105700, 2028], ['Noa Lang', 100000, 2030],
  ['Rasmus Højlund', 177000, 2030], ['Benoît Badiashile', 100000, null], ['Alisson Santos', 65300, 2030], ['Luca Marianucci', 35800, 2032],
  ['Rafa Marín', 42700, 2029],
  // ita-palermo
  ['Joel Pohjanpalo', null, 2029],
  // ita-parma
  ['Adrián Bernabé', 19800, 2027], ['Mandela Keita', 26700, 2029], ['Simone Lontani', null, 2030], ['Sascha Britschgi', 2500, 2030],
  ['Giovanni Daffara', null, 2031], ['Benjamin Cremaschi', null, 2031],
  // ita-roma
  ['Nahuel Molina', 100000, 2030], ['Marten de Roon', 72000, 2028], ['Santiago Castro', 77000, 2031], ['Mile Svilar', 123000, 2030],
  ['Gianluca Mancini', 123000, 2029], ['Evan Ndicka', 100000, 2028], ['Mario Hermoso', 145000, 2027], ['Bryan Cristante', 123000, 2028],
  ['Manu Koné', 100000, 2029], ['Lorenzo Pellegrini', 88500, 2027], ['Paulo Dybala', 88500, 2027], ['Matías Soulé', 71200, 2029],
  ['Konstantinos Koulierakis', 55700, 2031], ['Leonardo Balerdi', 81000, 2028], ['Rodrigo Mora', 71200, 2031], ['Daniele Ghilardi', 35500, 2030],
  ['Devis Vásquez', 13500, 2027], ['Donyell Malen', 162500, 2030], ['Wesley França', 88500, 2030], ['Emanuele Lulli', 10500, 2027],
  // ita-sampdoria
  ['Yari Verschaeren', null, 2029],
  // ita-sassuolo
  ['Kristian Thorstvedt', 14800, 2027], ['Domenico Berardi', 105700, 2030], ['Rafa Obrador', 14400, null], ['Luca Lipani', 3300, 2028],
  ['Vasilije Adzic', 17800, 2027],
  // ita-torino
  ['Pietro Comuzzo', 35500, null], ['Rolando Mandragora', 53800, 2029], ['Saúl Coco', 35600, 2029], ['Marcus Pedersen', 25000, 2027],
  ['Nikola Vlašić', 53500, 2027], ['Ché Adams', 71200, 2027], ['Giovanni Simeone', null, 2028], ['Duván Zapata', 96000, 2027],
  ['Lucas Perri', 57700, null], ['Alessio Cacciamani', 25700, 2031], ['Niccolò Fortini', 3600, 2027], ['Diego Mascardi', null, 2031],
  // ita-udinese
  ['David Alaba', 72000, 2027], ['Maduka Okoye', 17300, 2028], ['Jesper Karlström', 35600, 2028], ['Jakub Piotrowski', 21300, 2029],
  ['Keinan Davis', 36900, 2031], ['Nicolò Zaniolo', 64000, 2029], ['Alessandro Zanoli', 17900, 2029], ['Lennon Miller', 14200, 2030],
  ['Matteo Palma', 14200, 2031], ['Juan David Arizala', 7100, 2030],
  // ita-venezia
  ['Lorenzo Montipò', 18500, 2028], ['Matías Moreno', 23000, 2027], ['Toni Fernández', 10000, 2027], ['Rufai Mohammed', null, 2027],
  // ita-verona
  ['Suat Serdar', 39400, 2028],
  // ksa-ahli
  ['Francisco Trincão', 230000, 2030], ['Édouard Mendy', null, 2028], ['Roger Ibañez', 192300, 2027], ['Galeno', 200000, 2028],
  ['Ivan Toney', 450000, 2028], ['Eduard Spertsyan', 48000, 2029], ['Valentin Atangana', 57700, 2028], ['Matheus Gonçalves', null, 2027],
  // ksa-diriyah
  ['Darwin Núñez', 288000, 2029], ['Enzo Millot', 192300, 2028],
  // ksa-ettifaq
  ['Moussa Dembélé', 67300, 2027],
  // ksa-hilal
  ['Gabriel Martinelli', 385000, 2030], ['Ollie Watkins', 288000, 2029], ['Crysencio Summerville', 325000, 2030], ['Yassine Bounou', 192000, 2028],
  ['Theo Hernández', 394000, 2028], ['Rúben Neves', null, 2029], ['Sergej Milinković-Savić', 480000, 2028], ['Karim Benzema', 1923000, 2027],
  ['Mohamed Kader Meïté', 96500, 2029],
  // ksa-ittihad
  ['Richard Ríos', 75000, null], ['Youssef En-Nesyri', 288500, 2028], ['Houssem Aouar', 115000, 2028], ['Steven Bergwijn', 173000, 2027],
  ['Roger Fernandes', 69200, 2029], ['Dion Lopy', 48000, 2030], ['George Ilenikhena', 120000, 2029], ['Jan-Carlo Simic', 105700, 2029],
  // ksa-nassr
  ['Bento', 115000, 2028], ['Mohamed Simakan', 265000, 2029], ['Kingsley Coman', 385000, 2028], ['Sadio Mané', 769000, 2027],
  ['João Félix', 337000, 2027], ['Cristiano Ronaldo', 3850000, 2027], ['Samu Costa', 96200, 2030], ['Ângelo Gabriel', 70000, 2029],
  // ksa-qadsiah
  ['Julián Quiñones', null, 2029],
  // ksa-shabab
  ['Yannick Carrasco', 250000, 2027],
  // mex-america
  ['Santiago Bueno', 47900, 2028], ['Raphael Veiga', null, 2029],
  // mex-monterrey
  ['Esteban Andrada', null, 2027], ['Lucas Ocampos', null, 2027],
  // ned-ajax
  ['Simon Adingra', 46200, null], ['Marc-André ter Stegen', 38800, null], ['Daley Blind', 38500, 2027], ['Viktor Tsygankov', 48000, 2029],
  ['Sofyan Amrabat', 48000, 2028], ['Julian Brandt', 48000, 2029], ['Thilo Kehrer', 67300, null], ['Caio Henrique', 38500, 2030],
  ['Youri Baas', 14500, 2028], ['Lucas Rosa', 9600, 2029], ['Davy Klaassen', 34600, 2027], ['Steven Berghuis', 57700, 2027],
  ['Oliver Edvardsen', 19800, 2028], ['Kasper Dolberg', 48000, 2029], ['Tolu Arokodare', 44200, null], ['Abdoulaye Camara', 3700, 2029],
  ['Gastón Ávila', null, 2028], ['Jofre Torrents', 11500, 2030], ['Marcos Leonardo', 75000, 2031], ['Viktor Tsyhankov', null, 2029],
  ['Jorthy Mokio', 15000, 2031], ['Abdellah Ouazane', null, 2028], ['Aaron Bouwman', 7700, 2030],
  // ned-az
  ['Rome-Jayden Owusu-Oduro', 6700, 2030], ['Wouter Goes', 6900, 2028], ['Peer Koopmeiners', 7700, 2028], ['Elijah Dijkstra', 7700, 2029],
  ['Ayoub Oufkir', 5800, 2030], ['Bendegúz Kovács', null, 2029], ['Kees Smit', 3500, 2028],
  // ned-feyenoord
  ['Thomas Beelen', 15000, 2028], ['Gijs Smal', 18800, 2028], ['Sem Steijn', 28800, 2029], ['Anis Hadj Moussa', 15000, 2030],
  ['Charles Vanhoutte', 16500, 2030], ['Gonçalo Borges', 19200, 2029], ['Jordan Bos', 16900, 2029], ['Luciano Valente', 15300, 2029],
  ['Mats Deijl', 15000, 2028], ['Stephano Carrillo', null, 2029], ['Tsuyoshi Watanabe', 16900, 2029], ['Givairo Read', 5800, 2029],
  ['Thijs Kraaijeveld', 5800, 2028], ['Shaqueel Van Persie', null, 2028],
  // ned-nec
  ['Almugera Kabar', 14400, 2027],
  // ned-psv
  ['Sven Mijnans', 42300, 2031], ['Matej Kovář', null, 2030], ['Jerdy Schouten', 45200, 2030], ['Armando Obispo', 13500, 2027],
  ['Ryan Flamingo', 28800, 2029], ['Mauro Júnior', 15000, 2029], ['Sergiño Dest', 57700, 2028], ['Guus Til', 45200, 2028], ['Ricardo Pepi', 35100, 2030],
  ['Adamo Nagalo', 15000, 2028], ['Ayoni Santos', 6700, 2031], ['Dennis Man', 57700, 2029], ['Filip Kostić', null, 2028],
  ['Kiliann Sildillia', 13400, 2030], ['Kodai Sano', 25000, 2031], ['Nick Olij', 13300, 2029], ['Ruben van Bommel', 16300, 2030],
  ['Sami Ouaissa', 18000, 2031], ['Yarek Gasiorowski', 19200, 2030], ['Esmir Bajraktarevic', 6700, 2030],
  // ned-twente
  ['Wout Weghorst', null, 2028], ['Lars Unnerstall', 6900, 2027], ['Ruud Nijstad', 1200, 2027], ['Lucas Vennegoor Of Hesselink', 1300, 2028],
  // ned-utrecht
  ['Vasilios Barkas', 9400, 2028], ['Yoann Cathline', 9400, 2029], ['Noah Ohio', 14400, 2027], ['Adrian Blake', 2900, 2027],
  ['Marius Broholm', 16500, 2027], ['Kevin Paredes', 14400, 2027],
  // por-benfica
  ['Clément Lenglet', 75000, 2028], ['Alessandro Circati', null, 2031], ['Anatoliy Trubin', 75000, 2028], ['Tomás Araújo', 57700, 2031],
  ['Samuel Dahl', 38500, 2029], ['Fredrik Aursnes', 57700, 2029], ['Georgiy Sudakov', 23000, 2029], ['Andreas Schjelderup', 6700, 2028],
  ['Vangelis Pavlidis', 52700, 2029], ['Dodi Lukébakio', 57700, 2030], ['João Palhinha', null, 2030], ['Gianluca Prestianni', 19800, 2029],
  // por-braga
  ['Ricardo Horta', 20000, 2028], ['Diego Rodrigues', 4800, 2027],
  // por-gilvicente
  ['Gil Martins', 4800, 2028],
  // por-porto
  ['Santiago Giménez', 77000, 2029], ['Diogo Costa', 38500, 2027], ['Jan Bednarek', 67300, 2029], ['Nehuén Pérez', 34500, 2029],
  ['Jakub Kiwior', 67300, 2030], ['Alberto Costa', 34500, 2030], ['Francisco Moura', 20000, 2029], ['Alan Varela', 38500, 2030],
  ['Victor Froholdt', 14500, 2030], ['Gabri Veiga', 57700, 2030], ['William Gomes', 12500, 2029], ['Samu Aghehowa', 34500, 2029],
  ['Borja Sainz', 26300, 2030], ['Gabriel Veron', null, 2027], ['Hwang In-beom', null, 2029], ['João Costa', 9600, 2030], ['Pablo Rosario', 23000, 2029],
  ['Vasco Sousa', null, 2030], ['Martim Fernandes', null, 2028],
  // por-sporting
  ['Rodrigo Zalazar', 53800, 2031], ['Rui Silva', 20000, 2028], ['Gonçalo Inácio', 34600, 2028], ['Zeno Debast', 20000, 2029],
  ['Ivan Fresneda', 27000, 2028], ['Maximiliano Araújo', 23000, 2029], ['Geny Catamo', 7700, 2028], ['Fotis Ioannidis', 30700, 2030],
  ['Kaique Pereira', null, 2031], ['Sergi Altimira', 50000, 2031], ['Luis Guilherme', null, 2030],
  // por-vitoria
  ['Charles', 3500, 2027], ['Oumar Camara', 1300, 2029], ['Miguel Nogueira', 1700, 2028], ['Matija Mitrovic', 5400, 2029],
  // sco-aberdeen
  ['Kevin Nisbet', 12000, 2028], ['Findlay Marshall', null, 2028], ['Tony Yogane', 3600, 2030], ['Mitchel Frame', 3000, 2029],
  // sco-celtic
  ['Cameron Carter-Vickers', 44300, 2029], ['Liam Scales', 18000, 2028], ['Alistair Johnston', 29900, 2029], ['Kieran Tierney', 59900, 2030],
  ['Callum McGregor', 44300, 2028], ['Benjamin Nygren', 29900, 2029], ['Callum Osmand', 3000, 2029],
  // sco-rangers
  ['Lawrence Shankland', 35900, 2028], ['Nicolas Raskin', 18000, 2027], ['Findlay Curtis', 12000, 2027], ['Kosta Nedeljkovic', 12000, 2027],
  // tur-basaksehir
  ['Muhammed Şengezer', 14400, 2028], ['Saba Kharebashvili', null, 2030], ['Hamza Güreler', 9600, 2028], ['Deniz Dilmen', null, 2027],
  // tur-besiktas
  ['Leandro Trossard', 192000, 2029], ['Emmanuel Agbadou', 73000, 2030], ['Dušan Vlahović', 192300, 2029], ['Wilfred Ndidi', 66500, 2028],
  ['Orkun Kökçü', 120000, 2030], ['Rafa Silva', 144500, 2027], ['Milot Rashica', 48000, 2027], ['Ilhan Fakili', 12500, 2030],
  ['Taylan Bulut', 19200, 2030],
  // tur-corum
  ['Mohamed Diomande', 25000, 2029], ['Ermin Mahmic', 24000, 2029],
  // tur-fenerbahce
  ['Nathan Aké', 134000, 2029], ['Vedat Muriqi', 96200, 2029], ['Matteo Guendouzi', null, 2030], ['Romelu Lukaku', 119200, 2027],
  ['Mason Greenwood', 192300, 2030], ['Mert Günok', 36200, 2028], ['Ederson', 192300, 2028], ['Milan Škriniar', 215300, 2029],
  ['Nélson Semedo', 96200, 2028], ['Archie Brown', 36200, 2028], ['İsmail Yüksek', 12100, 2028], ['Marco Asensio', 265300, 2028],
  ['Kerem Aktürkoğlu', 107700, 2029], ['N\'Golo Kanté', 211000, 2028], ['Bartuğ Elmaz', 3700, 2028], ['Emre Demir', null, 2027],
  ['Kojo Peprah Oppong', 36500, 2030], ['Ognjen Mimović', null, 2029], ['Rodrigo Becão', 44300, 2027], ['Tarık Çetin', 7300, 2029],
  ['İrfan Can Eğribayat', 4800, 2027], ['İrfan Can Kahveci', 36200, 2028],
  // tur-galatasaray
  ['Lesley Ugochukwu', 66300, null], ['Rafael Leão', 240000, 2030], ['El Chadaille Bitshiabu', 54800, 2029], ['Uğurcan Çakır', 55800, 2030],
  ['Davinson Sánchez', 107700, 2029], ['Abdülkerim Bardakcı', 60200, 2027], ['Wilfried Singo', 115400, 2030], ['Roland Sallai', 60200, 2028],
  ['Lucas Torreira', 80000, 2028], ['İlkay Gündoğan', 107700, 2027], ['Gabriel Sara', 66300, 2029], ['Yunus Akgün', 60200, 2029],
  ['Barış Alper Yılmaz', 72100, 2028], ['Leroy Sané', 215300, 2028], ['Victor Osimhen', 360000, 2029], ['Eyüp Aydın', 7700, 2027],
  ['Halil Dervişoğlu', 38500, 2027], ['Jankat Yılmaz', 2900, 2027], ['Renato Nhaga', 14500, 2030],
  // tur-trabzon
  ['Mohamed Salah', 410000, 2028], ['André Onana', 138500, null], ['Stefan Savić', 60000, 2027], ['Paul Onuachu', 48000, 2028],
  ['Fabinho', 170000, 2028], ['Cihan Canak', 15000, 2027],
  // usa-atlanta
  ['Miguel Almirón', 106300, 2027], ['Luke Brennan', 2200, 2027],
  // usa-austin
  ['Facundo Torres', 77600, 2030], ['Micah Burton', 2200, 2027], ['Ervin Torres', 1500, 2028],
  // usa-charlotte
  ['Kristijan Kahlina', 13600, null], ['Pep Biel', 48700, 2027], ['Jack Neeley', 2500, null], ['Morrison Agyemang', 4200, 2029],
  // usa-cincinnati
  ['Roman Celentano', 9200, 2027], ['Evander', 56200, 2027], ['Kévin Denkey', 66700, 2028], ['Kristian Fletcher', 2000, null],
  ['Stefan Chirila', 2000, 2028],
  // usa-columbus
  ['Wessam Abou Ali', 31600, 2027], ['Taha Habroune', 1800, 2027],
  // usa-galaxy
  ['Sergi Roberto', null, 2028], ['Riqui Puig', 89900, 2027], ['Marco Reus', 10600, 2027], ['Riley Dalgado', 1500, 2027],
  // usa-lafc
  ['Hugo Lloris', 12300, null], ['Son Heung-min', 195800, 2027], ['Denis Bouanga', 65100, 2027], ['Jude Terry', 1400, 2027],
  // usa-miami
  ['Casemiro', 296600, 2027], ['Óscar Ustari', 12200, null], ['Rodrigo De Paul', 170000, 2029], ['Lionel Messi', 497400, 2028],
  ['Tadeo Allende', 17600, 2030], ['Germán Berterame', 49100, 2029], ['Micael', 13200, null], ['Israel Boatwright', 1900, null],
  ['Tyler Hall', 3200, 2027],
  // usa-minnesota
  ['Kieran Chandler', 1500, null],
  // usa-nashville
  ['Hany Mukhtar', 94900, null], ['Sam Surridge', 104000, 2028], ['Reed Baker-Whiting', 4800, 2028], ['Matthew Corcoran', 2000, 2027],
  // usa-nyrb
  ['Emil Forsberg', 94900, null], ['Julián Bazán', 4800, 2028], ['Nehuen Benedetti', 2800, 2029], ['Rafael Mosquera', 1500, 2028],
  // usa-orlando
  ['Antoine Griezmann', 203500, 2028], ['Martín Ojeda', 18100, null], ['Zakaria Taifi', 1400, null],
  // usa-philadelphia
  ['Andre Blake', 17600, null], ['Kai Wagner', null, 2029], ['Ezekiel Alladoh', 7900, 2028], ['Andrew Rick', 2000, 2028],
  ['Frankie Westfield', 2000, 2028],
  // usa-portland
  ['Diego Chará', 6800, null], ['David Da Costa', 60200, 2028], ['Sawyer Jura', 1500, 2027],
  // usa-seattle
  ['Stefan Frei', 6400, 2027], ['Albert Rusnák', 47100, null], ['Jordan Morris', 41500, 2027], ['Stuart Hawkins', 2000, null],
  ['Sebastian Gomez', 1500, 2029],
  // usa-toronto
  ['Josh Sargent', 92200, 2031], ['Lazar Stefanovic', 2000, 2028], ['Richard Chukwu', null, 2030], ['Antone Bossenberry', null, 2029],
  // usa-vancouver
  ['Yohei Takaoka', 13600, 2027], ['Thomas Müller', 90300, null], ['Ryan Gauld', 61400, 2027], ['Brian White', 18700, 2027],
  ['Tate Johnson', 1500, 2027], ['Bruno Caicedo', 6800, 2029], ['Jeevan Badwal', 2000, 2027],
];
