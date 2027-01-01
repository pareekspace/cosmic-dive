# From project root, redirect stdout to vN/candidate.txt. Exclude changing reports.
require 'digest'
paths = File.readlines('tasks/SS-03/v3/candidate.txt').map{|line| line.match(/^SHA256\((.+)\)=/)[1]}
paths.concat Dir['cache/jpl/{199,299,599,699,799,899}-10-{3,5}m.json',
                 'public/verify-planets*','tasks/SS-04A/*.{rb,txt}','tasks/SS-04A/research.md']
paths.concat %w[acquisition/planets.rb public/planets.json public/check-planets.json]
paths.uniq.sort.each{|f| puts "SHA256(#{f})= #{Digest::SHA256.file(f).hexdigest}"}
