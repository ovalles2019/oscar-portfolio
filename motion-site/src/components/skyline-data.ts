// Local site coordinates in metres east and north, centred near the west end.
export const towers = [
  {name:'Reunion Tower', x:-559, y:-280, h:171, detail:'A geodesic sphere crowns the observation decks. Look for its lights in the twilight view.', source:'Reunion_Tower'},
  {name:'Bank of America Plaza', x:-87, y:238, h:281, detail:'Stepped corners and green edge lighting trace the outline of the tallest tower in this view.', source:'Bank_of_America_Plaza_(Dallas)'},
  {name:'Fountain Place', x:40, y:770, h:220, detail:'The sloping planes of the glass crown change shape as you move around the tower.', source:'Fountain_Place'},
  {name:'Renaissance Tower', x:107, y:381, h:270, detail:'The roof rises about 220 m. The central spire brings the total to about 270 m.', source:'Renaissance_Tower_(Dallas)'},
  {name:'Comerica Bank Tower', x:603, y:416, h:240, detail:'Look east of the downtown core for the broad tower with an arched crown.', source:'Comerica_Bank_Tower'},
];

// Approximate camera fits from visible crowns and rooflines. Frame size 612 × 408.
// East, north, elevation, heading (radians), focal length and horizon (pixels).
export const views = [
  {label:'Golden hour',file:'IMG_0254.jpeg',credit:'Jeremy Poland',camera:[-677,-619,111,.676,528,171]},
  {label:'Sunset',file:'IMG_0257.jpeg',credit:'f11photo',camera:[-425,-151,175,.728,429,180]},
  {label:'Twilight',file:'IMG_0255.jpeg',credit:'dibrova',camera:[-1406,-1450,1.35,.703,1672,374]},
  {label:'Night',file:'IMG_0256.jpeg',credit:'Jacob Boomsma',camera:[703,200,171,-.88966,373,133]},
];
export const photoURL=(view:number)=>'/dallas/'+views[view].file;
