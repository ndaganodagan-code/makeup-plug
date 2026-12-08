-- Initial content: the four official services, product categories and gallery.
-- Images point at files shipped in /public/images; replace them from the admin dashboard any time.
insert into public.services (id, slug, name, price, tagline, description, inclusions, image, is_mobile, sort) values
('svc-simple-glam','simple-glam','Simple Glam',50000,'Natural, polished, effortless.','A beautiful, elegant and effortless makeup look for clients who love a natural yet polished appearance.',
 array['Skin preparation','Natural foundation application','Concealer and powder','Light eye makeup','Brow definition','Lip application','Finishing and setting'],'/images/natural-floral.webp',false,1),
('svc-extra-glam','extra-glam','Extra Glam',70000,'Defined, dramatic, unforgettable.','An enhanced glam experience for clients who want a more defined, polished and glamorous appearance.',
 array['Skin preparation','Flawless foundation application','Concealer and setting powder','Defined eyebrows','Enhanced eyeshadow','Eyeliner','False lashes','Contouring and highlighting','Lip definition','Professional finishing'],'/images/glam-smoky.webp',false,2),
('svc-desired-location','desired-location','Desired Location – We Come to You',120000,'Our mobile makeup service.','Enjoy professional makeup services at your preferred location. We bring the beauty experience to you, whether at home, a hotel or your event venue.',
 array['Professional makeup application','Skin preparation','Choice of makeup finish','Professional finishing and setting','Makeup service at your preferred location'],'/images/bridal-portrait.webp',true,3),
('svc-photoshoot','photoshoot-makeup','Photoshoot Makeup',100000,'Camera-ready from every angle.','Professional camera-ready makeup designed to enhance your features and create a flawless appearance for photoshoots, portraits and creative projects.',
 array['Skin preparation','Professional complexion application','Contouring and highlighting','Defined eye makeup','Professional finishing','Camera-ready makeup application'],'/images/editorial-rose.webp',false,4)
on conflict (id) do nothing;

insert into public.categories (name, "group") values
('Ladies'' handbags','handbags'),('Shoulder bags','handbags'),('Tote bags','handbags'),('Crossbody bags','handbags'),('Fashion handbags','handbags'),
('Foundation','cosmetics'),('Concealer','cosmetics'),('Lipstick','cosmetics'),('Lip gloss','cosmetics'),('Mascara','cosmetics'),('Eyeliner','cosmetics'),
('Makeup brushes','cosmetics'),('Face powder','cosmetics'),('Skincare products','cosmetics'),('Beauty accessories','cosmetics')
on conflict do nothing;

insert into public.gallery_images (src, category, caption, sort) values
('/images/glam-smoky.webp','Extra Glam','Soft smoky glam with lashes',1),
('/images/editorial-rose.webp','Photoshoot Makeup','Rose-gold editorial eyes',2),
('/images/bridal-portrait.webp','Bridal Makeup','Radiant bridal glow',3),
('/images/editorial-pink.webp','Photoshoot Makeup','Sculpted studio glam',4),
('/images/natural-floral.webp','Simple Glam','Fresh natural glam',5),
('/images/bridal-standing.webp','Bridal Makeup','Bridal reception look',6),
('/images/editorial-gems.webp','Special Occasion Makeup','Gem-accented eyes',7),
('/images/bridal-seated.webp','Special Occasion Makeup','Evening elegance',8);

-- After creating your own account on the website, make it an admin:
-- update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'namwanjejesca17@gmail.com');
