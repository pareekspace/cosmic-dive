require 'json'
def page(name)
 JSON.parse(File.read("#{__dir__}/browser/#{name}.txt").sub('Result: ',''))
end
def data(name)
 JSON.parse(page(name).sub(/^PASS\n/,''))
end
raise unless data('earth')['pass']
o=data('orientation')
raise unless o['result']=='PASS'
o['bodies'].each{|b| puts [b['name'],b['arcsec']['withheld']].inspect}
%w[earth-playback orientation-playback playback planets-playback planets].each{|p| raise p unless page(p).start_with?('PASS') && !page(p).include?('FAIL')}
s=data('sky')
raise unless s['rows']==100000 && s['projections'].size==8 && s['projections'].all?{|p|p['visible']>0 && p['missed']==0}
planets=data('planets')
body=nil
File.readlines("#{__dir__}/results.txt").each do |line|
 label,count,*vals=line.split
 if planets.key?(label)
  body=planets[label];raise unless page('planets-playback').include?(label+' search')
 elsif body && %w[knots shared mid withheld subset distinct].include?(label)
  key={'mid'=>'midpoints','distinct'=>'distinctWithheld'}.fetch(label,label)
  group=body.fetch(key)
  raise unless group['count']==count.to_i
  %w[mm mm_s].each_with_index do |metric,k|
   %w[max rms].each_with_index do |stat,i|
    a=vals[4*k+i].to_f;b=group[metric][stat]
    raise [label,key,metric,a,b].inspect unless (a-b).abs<1e-8
   end
  end
 end
end
puts 'Eight regression pages PASS; JS position and diagnostic velocity max/RMS agree with independent raw checks to <1e-8 mm or mm/s.'
