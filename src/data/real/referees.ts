/* Referees for the real-world database: well-known top-flight referees by country, as of about 2025. Some may
   since have retired or moved on; a world file (or the editor) can replace the list. Strictness is not given
   here: the game derives a mild, made-up value for each (see engine/referees.ts), which is a game setting and
   not a judgement of the real referee. Countries without a list get generated names. */
import type { RefereeDef } from '../../engine/worlddef';

const list = (country: string, names: string[]): RefereeDef[] => names.map((name) => ({ name, country }));

export const REAL_REFEREES: RefereeDef[] = [
  ...list('eng', ['Michael Oliver', 'Anthony Taylor', 'Simon Hooper', 'Chris Kavanagh', 'Paul Tierney', 'Stuart Attwell', 'Robert Jones', 'Craig Pawson', 'Andy Madley', 'Jarred Gillett', 'Peter Bankes', 'John Brooks', 'Darren England', 'Tim Robinson', 'Samuel Barrott', 'Tom Bramall', 'Michael Salisbury', 'Tony Harrington']),
  ...list('esp', ['José Luis Munuera Montero', 'Jesús Gil Manzano', 'Alejandro Hernández Hernández', 'Ricardo de Burgos Bengoetxea', 'Juan Martínez Munuera', 'César Soto Grado', 'José María Sánchez Martínez', 'Javier Alberola Rojas', 'Guillermo Cuadra Fernández', 'Miguel Ángel Ortiz Arias', 'Pablo González Fuertes', 'Alejandro Muñiz Ruiz', 'Mario Melero López', 'Isidro Díaz de Mera']),
  ...list('ita', ['Davide Massa', 'Maurizio Mariani', 'Marco Guida', 'Simone Sozza', 'Daniele Doveri', 'Federico La Penna', 'Michael Fabbri', 'Fabio Maresca', 'Luca Pairetto', 'Marco Di Bello', 'Matteo Marcenaro', 'Andrea Colombo', 'Livio Marinelli', 'Antonio Rapuano', 'Daniele Chiffi', 'Gianluca Aureliano']),
  ...list('ger', ['Felix Zwayer', 'Daniel Siebert', 'Deniz Aytekin', 'Tobias Stieler', 'Sascha Stegemann', 'Harm Osmers', 'Bastian Dankert', 'Robert Schröder', 'Tobias Welz', 'Marco Fritz', 'Christian Dingert', 'Benjamin Brand', 'Frank Willenborg', 'Patrick Ittrich', 'Tobias Reichel', 'Sven Jablonski', 'Florian Badstübner', 'Martin Petersen']),
  ...list('fra', ['Clément Turpin', 'François Letexier', 'Benoît Bastien', 'Willy Delajod', 'Jérémie Pignard', 'Eric Wattellier', 'Benoît Millot', 'Ruddy Buquet', 'Stéphanie Frappart', 'Hakim Ben El Hadj', 'Mathieu Vernice', 'Pierre Gaillouste', 'Jérôme Brisard', 'Thomas Léonard']),
  ...list('por', ['Artur Soares Dias', 'João Pinheiro', 'António Nobre', 'Luís Godinho', 'Fábio Veríssimo', 'Hélder Malheiro', 'Nuno Almeida', 'Tiago Martins', 'Manuel Mota', 'João Gonçalves', 'Miguel Nogueira', 'Cláudio Pereira']),
  ...list('ned', ['Danny Makkelie', 'Serdar Gözübüyük', 'Allard Lindhout', 'Dennis Higler', 'Jochem Kamphuis', 'Joey Kooij', 'Kevin Blom', 'Martin van den Kerkhof', 'Pol van Boekel', 'Rob Dieperink', 'Erwin Blank', 'Sander van der Eijk']),
  ...list('bel', ['Lawrence Visser', 'Erik Lambrechts', 'Jan Boterberg', 'Nathan Verboomen', 'Bram Van Driessche', 'Lothar D’Hondt', 'Wim Smet', 'Kevin Van Damme']),
  ...list('tur', ['Halil Umut Meler', 'Arda Kardeşler', 'Ali Şansalan', 'Atilla Karaoğlan', 'Zorbay Küçük', 'Mete Kalkavan', 'Abdulkadir Bitigen', 'Ümit Öztürk', 'Volkan Bayarslan']),
  ...list('sco', ['Nick Walsh', 'John Beaton', 'Don Robertson', 'Kevin Clancy', 'Steven McLean', 'Euan Anderson', 'David Dickinson', 'Grant Irvine', 'Matthew MacDermid']),
  ...list('bra', ['Anderson Daronco', 'Wilton Pereira Sampaio', 'Raphael Claus', 'Ramon Abatti Abel', 'Bruno Arleu de Araújo', 'Flavio Rodrigues de Souza', 'Savio Pereira Sampaio', 'Rafael Rodrigo Klein', 'Paulo César Zanovelli', 'Wagner do Nascimento Magalhães']),
  ...list('arg', ['Facundo Tello', 'Darío Herrera', 'Fernando Rapallini', 'Yael Falcón Pérez', 'Nicolás Ramírez', 'Andrés Merlos', 'Pablo Echavarría', 'Leandro Rey Hilfer']),
  ...list('usa', ['Ismail Elfath', 'Armando Villarreal', 'Allen Chapman', 'Drew Fischer', 'Victor Rivas', 'Joe Dickerson', 'Rosendo Mendoza', 'Chris Penso', 'Tori Penso', 'Jon Freemon', 'Ramy Touchan', 'Alex Chilowicz']),
  ...list('mex', ['César Arturo Ramos', 'Fernando Guerrero', 'Marco Antonio Ortiz', 'Adonai Escobedo', 'Katia García', 'Jorge Isaac Rojas', 'Luis Enrique Santander']),
];
