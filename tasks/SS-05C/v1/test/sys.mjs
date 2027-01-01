// System under test, chosen by the environment variable P (planet ID).
import {readFileSync} from 'node:fs';
const J=f=>JSON.parse(readFileSync(new URL('../../../../public/'+f,import.meta.url)));
export const P=+(process.env.P??799),grid=J(`satellites-${P}.json`);
export const PN=grid.parentName,SOL=grid.tracks[0].targetSolution,names=grid.tracks.map(t=>t.name),NUM=290*names.length;
export const JR={599:69911,699:58232,799:25362,899:24622}[P],PIT=P===699?.52:.12,states=J('planets.json').planets.find(p=>p.id===P).states;
