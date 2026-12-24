- Check design -> design rule for seeing if what you made is compatible with the printing company.
- Do not place the via's too close to the wire.
- Use vias to connect wires through multiple layers
- Use inner ground layer to connect ground.
	Use a copper region to create a ground net region where all ground via's will be connected to ground easily. 
- May want to use multiple vias for important power delivery such as for maybe capacitors.
- Use via's in a line to save space for tracks.
- Do not connect multiple objects to one via if possible for ground and power plane.
	 - each power pin should have their own via
- Press 'h' when clicking pin to see what other things it can route with.
- The wiring is like a puzzle, you have to make sure that if you make a track that it doesn't affect other tracks. (AKA. make sure that it doesn't cut of other tracks from reaching places that they need to).
- Use multiple layers to connect pins and to save space.
	- Example: Use layer 2 for long distance then place a via and use layer 3 to finish connecting. 
- Don't route traces close to the wall.
- Think about the PCB noise
	- Unwanted electrical signals that disrupt the circuit or other components.
		- Such as the interrupt feature picking up noise and feeding the microcontroller the wrong data. 
- when improving the circuit make it look better so you can recognize the tracks when you have the PCB in person and make it so they are spaced out to stop interference.
- Thicker tracks reduce resistance
- Power and ground tracks wider because you want current to go through.
- I could add a copper area to make it so that there is dissipation
# Power planes
- A wide copper area in a layer dedicated for a specific purpose.
- reduces heat and resistance.
- Ground planes are neighbor planes to signal planes.
	- if the ground plane is close then there will be small fields around the signal plane tracks but if it is far the fields are bigger. Which is a problem since other tracks can pick up the fields.
- To adjust power plane order you can 
# Impedance
- 

