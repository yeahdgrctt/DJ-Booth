Things to think about when choosing components
- SMT means that when we order the PCB the company can put it into your PCB !!!
- Maybe some components will require different currents. If I am going to be using a battery powered device I may want to use components with low current requirements.
- The components also require certain voltages to work
- The accelerometer can wake up the microcontroller when detects movement ( Motion interrupt in the datasheet)
- An internal oscillator generates the clock signal that sets the timing for a CPU’s operations. Its frequency affects how quickly the CPU can work
- For battery powered devices the sleep mode current should be low so that when you aren't using the device the battery doesn't get drained.
- Need IC in data sheet to communicate with accelerometer. 
- The PCB need support components to support the key components.
- Through hole pins are for where we will solder.
- The pitch in the pin header is the difference in distance between the pins.
- Use the ground feature to close of the circuit because then the current won't flow!
- Connect 0 ohm resistor to ID pin on the USB connector for safety and just if you don't want much.
- You can connect ground to parts you don't want to use I think.
- Diodes are used to preventing fighting between different power supplies
- If one voltage is bigger than the other it will fight.
- Diode controls how current is going to flow. Only outside in not outside out.
- Power source voltage 5V -> diode forward voltage .5V -> 4.5 volt input from the power supply.
- Power= current times voltage. This means that the diode will get hot so make sure the heat doesn't get to high.
# Diode
- Forward voltage 
- Forward current
# Voltage regulator
- Maintains a constant output voltage.
- Important parameters
	- maximum input voltage
	- maximum output current
	- What current does it consume from the power supply?
	- The heat, it can get very hot
	- If difference between output voltage and input voltage is high I should think about the heat dissipation.
- To calculate the power dissipated as heat is $Voltage across regulator*Current$
- 
# Capacitor
- A capacitor temporarily stores electrical energy in an electric field and releases it when needed, acting like a short-term battery in circuits. It smooths voltage, filters signals, and provides quick bursts of power in devices like camera flashes and power supplies. It is a quality of life update basically for the voltage
- Used to decouple which smooths voltage
- Size of capacitor shows how much charge it can hold
# LED
- You usually want a resistor with this because you don't want a lot of current coming through here.
## How to calculate the LED resistor
- Check forward current and voltage
- Voltage of resistor is input voltage - voltage of the LED (Check the lowest forward current)
- $V_R =V_{Input}-V_{LED}$
- The forward current of the LED is what you would like to see coming through the resistor.
- After you find $V_R$ use Ohm's law $V=IR$ to find the value of the resistor.
## Choosing the resistor
- Closest higher resistance then what has been calculated.
# Transistor
- Can be used to control the LED
- Amplifies currents from weak to strong
- Switches electrical current on and off.
- Connects to ground 
- Important data sheet values
	- Maximum current flow
	- Maximum voltage
	- Voltage that can be put on the gate
	- Gate threshold - the voltage needed to open the gate 'G'
	- ![[Screenshot 2026-12-01 231330.png]]
- Drain source on resistance is the resistance between the D and S.
# Connector
- Connects PCB's
# Microcontroller
- To control the brightness of the LED 
- Need PWM moderation
- Developer board
- Evaluation board
- Gate resistor 
	- May need resistors between some pins and other things to avoid current problems
	- Limits maximum current.
# Net-label
- This is to connect to lines across the schematic without drawing a super long line.
- Useful for keeping schematic organized and nice.
# I^(2)C
- Used by microcontrollers to connect to sensors.
# Pull ups
- In a PCB, a pull-up resistor holds a signal line at a defined high voltage when nothing else is driving it, preventing the input from “floating” unpredictably. For example, with a button connected to ground, the input reads high when the button is open and low when it is pressed.
# Accelerometer 
- INT pin is to tell to the microcontroller that a change in movement has been detected.
# Programming support
- For the debugger which is the tool that is needed to add programs to the PCB there needs to be a support on the PCB itself to use the debugger.
# Push button
- Need to figure out how to debounce the signal. If there is no debounce the signal is a mess, but with it the signal is clear.
# Routing
- want the connected components to be close to each other to limit loss over distance.
- Watch out for some components having metal bottom when placing components underneath.
# Voltage dropout
- occurs when the input voltage gets to close to the output voltage.
# Pulldown resistors
- limits current
- 10kohms
# Header
# Dropout voltage
- Minimum voltage required across the regulator to make it work properly.



