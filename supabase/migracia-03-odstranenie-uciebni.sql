-- Odstránenie učební: ostávajú len V4 (všetky), N9 (všetky) a L9-P25, L9-P27.
-- Súvisiace záznamy (vybavenie, tipy, fotky, problémy, potvrdenia) sa zmažú cez "on delete cascade".
-- Budovy (buildings) sa nemenia.

delete from rooms
where not (
  building in ('V4', 'N9')
  or id in ('L9-P25', 'L9-P27')
);
