"""Split the validated raw response into browser assets. No coordinate math."""
from allsky import ensure, root, data, meta
import csv, shutil

ensure()
dest=root/'public'/'dr4'
dest.mkdir(exist_ok=True)
shutil.copyfile(meta,dest/'provenance.json')
def value(r,k):
    return r[k] or 'not reported'
def pair(r,k):
    return value(r,k)+' ± '+value(r,k+'_error') if r[k] else 'not reported'
with data.open() as src:
    positions=[]
    details=[]
    for i,r in enumerate(csv.DictReader(src)):
        positions.append(' '.join(r[k] for k in ('source_id','ra','dec','parallax','phot_g_mean_mag','bp_rp')))
        details.append('\t'.join([r['source_id'],r['designation']+' · ICRS · epoch J'+r['ref_epoch'],
            'RA '+r['ra']+'° ± '+value(r,'ra_error')+' mas   /   Dec '+r['dec']+'° ± '+value(r,'dec_error')+' mas',
            'Parallax '+pair(r,'parallax')+' mas   /   RUWE '+r['ruwe'],
            'G '+r['phot_g_mean_mag']+'   BP '+r['phot_bp_mean_mag']+'   RP '+r['phot_rp_mean_mag']+'   BP−RP '+r['bp_rp']+' mag',
            'μα* '+pair(r,'pmra')+'   μδ '+pair(r,'pmdec')+' mas/yr',
            'Radial velocity (km/s): '+pair(r,'radial_velocity')]))
        if len(positions)==5000:
            (dest/f'points{i//5000}.txt').write_text('\n'.join(positions))
            positions=[]
        if len(details)==500:
            (dest/f'info{i//500}.txt').write_text('\n'.join(details))
            details=[]
